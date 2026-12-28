import { createHmac } from 'node:crypto';
import type { ServerConfig } from './config';
import type { Incoming } from './autopilot';
import { MAX_CHAT_FILE, chatFileKind, safeFileName } from './chatFiles';

/**
 * WhatsApp through Green API (green-api.com): the firm's number is linked like WhatsApp Web by scanning a QR code.
 * New messages are read from the instance's notification queue with long polling, so no public URL is needed and
 * a message reaches the autopilot about a second after it arrives.
 */

export const GREEN_LINE = 'greenapi';

export const greenReady = (c: ServerConfig) => Boolean(c.greenApi.idInstance && c.greenApi.token);

/** Personal chats are addressed by phone number; group chats keep their full "…@g.us" id. */
const chatIdOf = (to: string) => (to.includes('@') ? to : `${to.replace(/[^\d]/g, '')}@c.us`);

async function green<T>(
  cfg: ServerConfig,
  method: string,
  opts: { http?: 'GET' | 'POST' | 'DELETE'; body?: unknown; suffix?: string; timeoutMs?: number } = {}
): Promise<T> {
  const { apiUrl, idInstance, token } = cfg.greenApi;
  const r = await fetch(`${apiUrl}/waInstance${idInstance}/${method}/${token}${opts.suffix ?? ''}`, {
    method: opts.http ?? (opts.body ? 'POST' : 'GET'),
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: AbortSignal.timeout(opts.timeoutMs ?? 20_000),
  });
  const text = await r.text();
  if (!r.ok) {
    const hint =
      r.status === 401 || r.status === 403
        ? ' Check the instance ID and API token.'
        : r.status === 466
        ? ' The Green API plan limit was reached for this month.'
        : '';
    throw new Error(`Green API ${method}: ${text.slice(0, 160) || `error ${r.status}`}.${hint}`);
  }
  return (text ? JSON.parse(text) : null) as T;
}

/**
 * WhatsApp bans linked numbers that behave like bulk senders, so automatic replies stay within what one busy
 * receptionist could send, and a chat that keeps answering back instantly (another bot) is cut off.
 */
const LIMITS = { perChatHour: 100, newChatsHour: 30, totalHour: 100 };
export const GREEN_PER_CHAT_HOUR = LIMITS.perChatHour;
const g = globalThis as {
  __almahyGreenGen?: number;
  __almahyGreenSent?: { chat: string; at: number }[];
  __almahyGreenSentIds?: Set<string>;
  __almahyGreenMe?: string;
};
const sentLog = () => (g.__almahyGreenSent ??= []);
/** Ids of our own messages, so a group member replying to one of them is recognised as talking to us. */
const sentIds = () => (g.__almahyGreenSentIds ??= new Set());

/** Empty when an automatic reply to this number is allowed now, otherwise the reason it is held back. */
export function greenAllow(to: string): string {
  const log = sentLog();
  const hourAgo = Date.now() - 3600_000;
  while (log.length && log[0].at < hourAgo) log.shift();
  const chat = chatIdOf(to);
  if (log.length >= LIMITS.totalHour) return `the safety limit of ${LIMITS.totalHour} automatic replies per hour was reached`;
  if (log.filter((s) => s.chat === chat).length >= LIMITS.perChatHour) {
    return `this chat got ${LIMITS.perChatHour} automatic replies in the last hour (possibly an automated sender)`;
  }
  const chats = new Set(log.map((s) => s.chat));
  if (!chats.has(chat) && chats.size >= LIMITS.newChatsHour) {
    return `the safety limit of ${LIMITS.newChatsHour} chats per hour was reached`;
  }
  return '';
}

/** Optional pause before a reply. Zero means the answer is sent as soon as it is ready. */
export function typingMs(_text: string): number {
  return 0;
}

export async function greenSend(cfg: ServerConfig, to: string, text: string): Promise<void> {
  const r = await green<{ idMessage?: string }>(cfg, 'sendMessage', { body: { chatId: chatIdOf(to), message: text.slice(0, 4000) } });
  sentLog().push({ chat: chatIdOf(to), at: Date.now() });
  if (r?.idMessage) {
    const ids = sentIds();
    ids.add(r.idMessage);
    if (ids.size > 2000) ids.delete(ids.values().next().value as string);
  }
}

/** Sends a photo, video or PDF. Green API uploads the bytes itself, so the file never needs a public link. */
export async function greenSendFile(
  cfg: ServerConfig,
  to: string,
  file: { bytes: Buffer; name: string; mime: string; caption?: string }
): Promise<void> {
  const { apiUrl, idInstance, token } = cfg.greenApi;
  const form = new FormData();
  form.set('chatId', chatIdOf(to));
  form.set('fileName', safeFileName(file.name));
  form.set('file', new Blob([new Uint8Array(file.bytes)], { type: file.mime }), safeFileName(file.name));
  if (file.caption?.trim()) form.set('caption', file.caption.trim().slice(0, 1000));
  const r = await fetch(`${apiUrl}/waInstance${idInstance}/sendFileByUpload/${token}`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(60_000),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Green API sendFileByUpload: ${text.slice(0, 160) || `error ${r.status}`}.`);
  const j = text ? (JSON.parse(text) as { idMessage?: string }) : null;
  sentLog().push({ chat: chatIdOf(to), at: Date.now() });
  if (j?.idMessage) {
    const ids = sentIds();
    ids.add(j.idMessage);
    if (ids.size > 2000) ids.delete(ids.values().next().value as string);
  }
}

/** Downloads a file a client sent. The link in the notification is used first, then Green API's download call. */
export async function greenDownload(
  cfg: ServerConfig,
  chatId: string,
  messageId: string,
  downloadUrl?: string
): Promise<Buffer> {
  let url = downloadUrl ?? '';
  if (!url) {
    const got = await green<{ downloadUrl?: string }>(cfg, 'downloadFile', {
      body: { chatId: chatIdOf(chatId), idMessage: messageId },
    });
    url = got?.downloadUrl ?? '';
  }
  if (!url) throw new Error('WhatsApp did not give a download link for that file.');
  const r = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`Could not download the WhatsApp file (${r.status}).`);
  const bytes = Buffer.from(await r.arrayBuffer());
  if (bytes.length > MAX_CHAT_FILE) throw new Error('That file is larger than 20 MB.');
  return bytes;
}

export async function greenRead(cfg: ServerConfig, from: string, messageId: string): Promise<void> {
  await green(cfg, 'readChat', { body: { chatId: chatIdOf(from), idMessage: messageId } });
}

/** "authorized" once the phone has scanned the QR code; anything else means WhatsApp is not linked yet. */
export async function greenState(cfg: ServerConfig): Promise<{ state: string; phone: string }> {
  const s = await green<{ stateInstance?: string }>(cfg, 'getStateInstance');
  let phone = '';
  if (s?.stateInstance === 'authorized') {
    const st = await green<{ wid?: string }>(cfg, 'getSettings').catch(() => null);
    phone = (st?.wid ?? '').replace(/@.*$/, '');
  }
  return { state: s?.stateInstance ?? 'unknown', phone };
}

export const GREEN_WEBHOOK_PATH = '/webhook/greenapi';

/** The secret Green API sends with every webhook. Derived from the instance token, so no extra key is needed. */
export function greenWebhookToken(cfg: ServerConfig): string {
  return createHmac('sha256', cfg.greenApi.token).update(`almahy-webhook:${cfg.greenApi.idInstance}`).digest('hex');
}

/** Makes Green API deliver new WhatsApp messages to the live site. */
export async function setGreenWebhook(cfg: ServerConfig, origin: string, force = false): Promise<void> {
  const webhookUrl = `${origin.replace(/\/+$/, '')}${GREEN_WEBHOOK_PATH}`;
  const webhookUrlToken = `Bearer ${greenWebhookToken(cfg)}`;
  if (!force) {
    const s = await green<{ webhookUrl?: string; webhookUrlToken?: string; incomingWebhook?: string }>(cfg, 'getSettings');
    const sameToken = !s?.webhookUrlToken || s.webhookUrlToken.endsWith(greenWebhookToken(cfg));
    if (s?.webhookUrl?.endsWith(GREEN_WEBHOOK_PATH) && sameToken && s?.incomingWebhook === 'yes') return;
  }
  await green(cfg, 'setSettings', { body: { webhookUrl, webhookUrlToken, incomingWebhook: 'yes' } });
}

/**
 * The notification queue only fills when no webhook URL is set and incoming-message notifications are on.
 * Returns false when the live site already receives the messages.
 */
async function prepare(cfg: ServerConfig): Promise<boolean> {
  const s = await green<{ webhookUrl?: string; incomingWebhook?: string; wid?: string }>(cfg, 'getSettings');
  g.__almahyGreenMe = (s?.wid ?? '').replace(/@.*$/, '');
  if (s?.webhookUrl?.endsWith(GREEN_WEBHOOK_PATH)) return false;
  if (!s?.webhookUrl && s?.incomingWebhook === 'yes') return true;
  await green(cfg, 'setSettings', { body: { webhookUrl: '', incomingWebhook: 'yes' } });
  return true;
}

/** True when the live site is the one receiving this instance's messages. */
async function liveWebhookOn(cfg: ServerConfig): Promise<boolean> {
  const s = await green<{ webhookUrl?: string }>(cfg, 'getSettings');
  return Boolean(s?.webhookUrl?.endsWith(GREEN_WEBHOOK_PATH));
}

interface Notification {
  receiptId: number;
  body?: {
    typeWebhook?: string;
    instanceData?: { idInstance?: number | string; wid?: string };
    timestamp?: number;
    idMessage?: string;
    senderData?: { chatId?: string; chatName?: string; senderName?: string; senderContactName?: string };
    messageData?: {
      typeMessage?: string;
      textMessageData?: { textMessage?: string };
      extendedTextMessageData?: { text?: string; forwardingScore?: number; stanzaId?: string; participant?: string };
      fileMessageData?: { caption?: string; downloadUrl?: string; fileName?: string; mimeType?: string };
      quotedMessage?: { stanzaId?: string; participant?: string };
    };
  };
}

/** Messages older than this when they come off the queue (e.g. after the PC was off) are not answered. */
const MAX_AGE_SEC = 15 * 60;

/** Turns a webhook delivery into a message for the autopilot. */
export function fromGreenWebhook(cfg: ServerConfig, payload: unknown): Incoming | null {
  const body = payload as Notification['body'];
  if (!body || typeof body !== 'object') return null;
  const instance = body.instanceData?.idInstance;
  if (instance !== undefined && String(instance) !== cfg.greenApi.idInstance) return null;
  const wid = body.instanceData?.wid;
  if (wid) g.__almahyGreenMe = wid.replace(/@.*$/, '');
  return toIncoming({ receiptId: 0, body });
}

export function toIncoming(n: Notification): Incoming | null {
  const b = n.body;
  if (b?.typeWebhook !== 'incomingMessageReceived' || !b.idMessage) return null;
  const chatId = b.senderData?.chatId ?? '';
  const group = chatId.endsWith('@g.us');
  // Personal chats and groups only: channels, broadcasts and status updates are never answered.
  if (!group && !chatId.endsWith('@c.us')) return null;
  if (b.timestamp && Date.now() / 1000 - b.timestamp > MAX_AGE_SEC) return null;
  const d = b.messageData ?? {};
  // "Forwarded many times" chain messages are not written by a client.
  if ((d.extendedTextMessageData?.forwardingScore ?? 0) >= 5) return null;
  const type = d.typeMessage ?? 'unknown';
  let text = (
    type === 'textMessage'
      ? d.textMessageData?.textMessage
      : type === 'extendedTextMessage' || type === 'quotedMessage'
      ? d.extendedTextMessageData?.text
      : d.fileMessageData?.caption
  ) ?? '';
  const sender = b.senderData?.senderContactName || b.senderData?.senderName || '';

  if (group) {
    // In a group the firm only speaks when spoken to: an @mention of its number, its name, or a reply to its message.
    const me = g.__almahyGreenMe ?? '';
    const quoted = d.quotedMessage ?? d.extendedTextMessageData ?? {};
    const addressed =
      (me && text.includes(`@${me}`)) ||
      /almahy|المحي|المهي/i.test(text) ||
      (quoted.stanzaId && sentIds().has(quoted.stanzaId)) ||
      (me && quoted.participant === `${me}@c.us`);
    if (!addressed) return null;
    if (me) text = text.split(`@${me}`).join('');
  }

  const fileData = d.fileMessageData;
  const fileName = safeFileName(fileData?.fileName || (type === 'imageMessage' ? 'photo.jpg' : type === 'videoMessage' ? 'video.mp4' : 'file'));
  const mime = fileData?.mimeType || (type === 'imageMessage' ? 'image/jpeg' : type === 'videoMessage' ? 'video/mp4' : '');
  const kind = type === 'imageMessage' || type === 'videoMessage' || type === 'documentMessage' ? chatFileKind(mime, fileName) : null;

  return {
    lineId: GREEN_LINE,
    lineDisplay: 'WhatsApp',
    from: group ? chatId : chatId.replace(/@c\.us$/, ''),
    name: group ? `${sender || 'Member'} (${b.senderData?.chatName || 'group'})` : sender,
    messageId: b.idMessage,
    type: type === 'textMessage' || type === 'extendedTextMessage' || type === 'quotedMessage' ? 'text' : type,
    text: text.trim(),
    file: kind
      ? { name: fileName, mime: mime || (kind === 'pdf' ? 'application/pdf' : kind === 'video' ? 'video/mp4' : 'image/jpeg'), kind, downloadUrl: fileData?.downloadUrl }
      : undefined,
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Answer as soon as the message arrives. A second message is handled next, in order. */
const QUIET_MS = 0;

function merge(msgs: Incoming[]): Incoming {
  const last = msgs[msgs.length - 1];
  const texts = msgs.map((m) => m.text).filter(Boolean);
  return { ...last, type: texts.length ? 'text' : last.type, text: texts.join('\n') };
}

/**
 * One listener per process. The dev server reloads this module on every change, so each new listener takes over
 * and the previous loop stops at its next turn instead of competing for the same queue.
 */
export function startGreenListener(
  getCfg: () => ServerConfig,
  onMessage: (m: Incoming) => Promise<unknown>,
  log: (level: 'info' | 'warning' | 'error', text: string) => void
): void {
  const gen = (g.__almahyGreenGen = (g.__almahyGreenGen ?? 0) + 1);
  let prepared = '';
  let checkedAt = 0;
  let lastError = '';
  const waiting = new Map<string, { msgs: Incoming[]; timer: ReturnType<typeof setTimeout> }>();

  const queue = (msg: Incoming) => {
    if (QUIET_MS <= 0) {
      onMessage(msg).catch((e: Error) => log('error', `Could not process a WhatsApp message: ${e.message}`));
      return;
    }
    const w = waiting.get(msg.from) ?? { msgs: [], timer: undefined as unknown as ReturnType<typeof setTimeout> };
    clearTimeout(w.timer);
    w.msgs.push(msg);
    w.timer = setTimeout(() => {
      waiting.delete(msg.from);
      onMessage(merge(w.msgs)).catch((e: Error) => log('error', `Could not process a WhatsApp message: ${e.message}`));
    }, QUIET_MS);
    waiting.set(msg.from, w);
  };

  const deliver = (msg: Incoming) => {
    // A photo, PDF or video is handled on its own, so a later text message cannot replace it.
    if (msg.file) {
      onMessage(msg).catch((e: Error) => log('error', `Could not process a WhatsApp file: ${e.message}`));
      return;
    }
    queue(msg);
  };

  void (async () => {
    while (g.__almahyGreenGen === gen) {
      const cfg = getCfg();
      if (!greenReady(cfg)) {
        prepared = '';
        await sleep(5_000);
        continue;
      }
      const account = `${cfg.greenApi.apiUrl}|${cfg.greenApi.idInstance}`;
      try {
        if (prepared !== account) {
          if (!(await prepare(cfg))) {
            const note = 'WhatsApp messages are answered by the live website.';
            if (lastError !== note) log('info', note);
            lastError = note;
            await sleep(60_000);
            continue;
          }
          prepared = account;
          checkedAt = Date.now();
          log('info', 'Green API connected: new WhatsApp messages are answered as they arrive.');
        } else if (Date.now() - checkedAt > 60_000) {
          checkedAt = Date.now();
          if (await liveWebhookOn(cfg).catch(() => false)) {
            prepared = '';
            continue;
          }
        }
        const n = await green<Notification | null>(cfg, 'receiveNotification', {
          suffix: '?receiveTimeout=20',
          timeoutMs: 30_000,
        });
        lastError = '';
        if (!n) continue;
        const msg = toIncoming(n);
        if (msg) deliver(msg);
        await green(cfg, 'deleteNotification', { http: 'DELETE', suffix: `/${n.receiptId}` });
        if (g.__almahyGreenGen !== gen) return;
      } catch (e) {
        const text = (e as Error).message;
        // 408: another listener (the one being replaced after a reload) still holds the long poll; just try again.
        if (text.includes('error 408')) {
          await sleep(2_000);
          continue;
        }
        if (text !== lastError) log('warning', text);
        lastError = text;
        await sleep(5_000);
      }
    }
  })();
}
