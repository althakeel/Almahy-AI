import { createHmac } from 'node:crypto';
import type { ServerConfig } from './config';
import { safeEqual } from './http';
import { GREEN_LINE, greenDownload, greenReady, greenRead, greenSend, greenSendFile } from './greenapi';
import { MAX_CHAT_FILE, chatFileKind, safeFileName } from './chatFiles';
import type { Incoming } from './autopilot';

/**
 * WhatsApp Cloud API (Meta). One app, one token, any number of business phone numbers ("lines").
 * Chats that came in through Green API use the line id GREEN_LINE and are answered through Green API instead.
 */

/** Whether replies on this line can be sent at all. */
export const lineReady = (cfg: ServerConfig, lineId: string) =>
  lineId === GREEN_LINE ? greenReady(cfg) : Boolean(cfg.whatsapp.token);

export interface IncomingMessage {
  lineId: string;
  lineDisplay: string;
  from: string;
  name: string;
  messageId: string;
  type: string;
  text: string;
  file?: { name: string; mime: string; kind: 'image' | 'video' | 'pdf'; downloadUrl?: string; mediaId?: string };
}

/** Meta signs every webhook with the App Secret. Anything without a valid signature is rejected. */
export function verifySignature(cfg: ServerConfig, raw: Buffer, header: string | undefined): boolean {
  if (!cfg.whatsapp.appSecret || !header) return false;
  const expected = 'sha256=' + createHmac('sha256', cfg.whatsapp.appSecret).update(raw).digest('hex');
  return safeEqual(expected, header);
}

interface WebhookBody {
  entry?: {
    changes?: {
      value?: {
        metadata?: { phone_number_id?: string; display_phone_number?: string };
        contacts?: { wa_id?: string; profile?: { name?: string } }[];
        messages?: {
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
          image?: { id?: string; mime_type?: string; caption?: string };
          video?: { id?: string; mime_type?: string; caption?: string };
          document?: { id?: string; mime_type?: string; caption?: string; filename?: string };
          button?: { text?: string };
          interactive?: {
            button_reply?: { title?: string };
            list_reply?: { title?: string; description?: string };
          };
        }[];
      };
    }[];
  }[];
}

export function parseWebhook(body: WebhookBody): IncomingMessage[] {
  const out: IncomingMessage[] = [];
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value;
      if (!v?.messages?.length) continue;
      const lineId = v.metadata?.phone_number_id ?? '';
      const lineDisplay = v.metadata?.display_phone_number ?? '';
      for (const m of v.messages) {
        if (!m.id || !m.from) continue;
        const contact = v.contacts?.find((c) => c.wa_id === m.from) ?? v.contacts?.[0];
        const media = m.image ?? m.video ?? m.document;
        const text =
          m.text?.body ??
          media?.caption ??
          m.button?.text ??
          m.interactive?.button_reply?.title ??
          m.interactive?.list_reply?.title ??
          '';
        const fileName = safeFileName(m.document?.filename || (m.image ? 'photo.jpg' : m.video ? 'video.mp4' : 'file'));
        const mime = media?.mime_type ?? '';
        const kind = media?.id ? chatFileKind(mime, fileName) : null;
        out.push({
          lineId,
          lineDisplay,
          from: m.from,
          name: contact?.profile?.name ?? '',
          messageId: m.id,
          type: m.type ?? 'unknown',
          text: text.trim(),
          file: kind && media?.id ? { name: fileName, mime, kind, mediaId: media.id } : undefined,
        });
      }
    }
  }
  return out;
}

async function graphPost(cfg: ServerConfig, lineId: string, payload: unknown) {
  const r = await fetch(
    `https://graph.facebook.com/${cfg.whatsapp.apiVersion}/${encodeURIComponent(lineId)}/messages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.whatsapp.token}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    }
  );
  const j = (await r.json().catch(() => ({}))) as { error?: { message?: string; code?: number } };
  if (!r.ok) {
    const code = j.error?.code;
    const hint =
      code === 131047
        ? ' (more than 24 hours since this person last wrote: an approved message template is required)'
        : code === 190
        ? ' (the WhatsApp token is invalid or expired)'
        : '';
    throw new Error(`${j.error?.message || `WhatsApp error ${r.status}`}${hint}`);
  }
}

export async function sendFile(
  cfg: ServerConfig,
  lineId: string,
  to: string,
  file: { bytes: Buffer; name: string; mime: string; caption?: string }
) {
  if (lineId === GREEN_LINE) return greenSendFile(cfg, to, file);
  const kind = chatFileKind(file.mime, file.name);
  if (!kind) throw new Error('Send a photo, a video (MP4) or a PDF.');
  const form = new FormData();
  form.set('messaging_product', 'whatsapp');
  form.set('type', file.mime);
  form.set('file', new Blob([new Uint8Array(file.bytes)], { type: file.mime }), safeFileName(file.name));
  const up = await fetch(`https://graph.facebook.com/${cfg.whatsapp.apiVersion}/${encodeURIComponent(lineId)}/media`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.whatsapp.token}` },
    body: form,
    signal: AbortSignal.timeout(60_000),
  });
  const uploaded = (await up.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!up.ok || !uploaded.id) throw new Error(uploaded.error?.message || `WhatsApp could not upload that file (${up.status}).`);
  const payload =
    kind === 'image'
      ? { type: 'image', image: { id: uploaded.id, caption: file.caption?.slice(0, 1000) } }
      : kind === 'video'
      ? { type: 'video', video: { id: uploaded.id, caption: file.caption?.slice(0, 1000) } }
      : { type: 'document', document: { id: uploaded.id, caption: file.caption?.slice(0, 1000), filename: safeFileName(file.name) } };
  await graphPost(cfg, lineId, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    ...payload,
  });
}

/** Downloads a photo, video or PDF the client sent, from whichever WhatsApp connection received it. */
export async function downloadIncoming(cfg: ServerConfig, msg: Incoming): Promise<Buffer> {
  if (!msg.file) throw new Error('That message has no file.');
  if (msg.lineId === GREEN_LINE) return greenDownload(cfg, msg.from, msg.messageId, msg.file.downloadUrl);
  if (!msg.file.mediaId) throw new Error('WhatsApp did not give a file id.');
  const meta = await fetch(`https://graph.facebook.com/${cfg.whatsapp.apiVersion}/${encodeURIComponent(msg.file.mediaId)}`, {
    headers: { Authorization: `Bearer ${cfg.whatsapp.token}` },
    signal: AbortSignal.timeout(20_000),
  });
  const info = (await meta.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
  if (!meta.ok || !info.url) throw new Error(info.error?.message || 'Could not find that WhatsApp file.');
  const file = await fetch(info.url, {
    headers: { Authorization: `Bearer ${cfg.whatsapp.token}` },
    signal: AbortSignal.timeout(60_000),
  });
  if (!file.ok) throw new Error(`Could not download the WhatsApp file (${file.status}).`);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > MAX_CHAT_FILE) throw new Error('That file is larger than 20 MB.');
  return bytes;
}

export async function sendText(cfg: ServerConfig, lineId: string, to: string, text: string) {
  if (lineId === GREEN_LINE) return greenSend(cfg, to, text);
  await graphPost(cfg, lineId, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { body: text.slice(0, 4000), preview_url: true },
  });
}

/** Reads a line's public details; used by the dashboard's connection check. */
export async function lineInfo(cfg: ServerConfig, lineId: string) {
  const r = await fetch(
    `https://graph.facebook.com/${cfg.whatsapp.apiVersion}/${encodeURIComponent(
      lineId
    )}?fields=display_phone_number,verified_name,quality_rating`,
    { headers: { Authorization: `Bearer ${cfg.whatsapp.token}` }, signal: AbortSignal.timeout(15_000) }
  );
  const j = (await r.json().catch(() => ({}))) as {
    display_phone_number?: string;
    verified_name?: string;
    error?: { message?: string };
  };
  if (!r.ok) throw new Error(j.error?.message || `WhatsApp error ${r.status}`);
  return { number: j.display_phone_number ?? '', name: j.verified_name ?? '' };
}

export async function markRead(cfg: ServerConfig, lineId: string, messageId: string, from = '') {
  if (lineId === GREEN_LINE) return greenRead(cfg, from, messageId);
  await graphPost(cfg, lineId, {
    messaging_product: 'whatsapp',
    status: 'read',
    message_id: messageId,
  });
}

/**
 * Notifies a staff member. Free text only works if they wrote to this line in the last 24 hours,
 * so when WHATSAPP_STAFF_TEMPLATE is set an approved template is used instead
 * (template body with two variables: {{1}} client, {{2}} summary).
 */
export async function notifyStaff(
  cfg: ServerConfig,
  lineId: string,
  staffPhone: string,
  client: string,
  summary: string
) {
  const to = staffPhone.replace(/[^\d]/g, '');
  if (!to) throw new Error('No staff WhatsApp number set for this line.');
  if (cfg.whatsapp.staffTemplate && lineId !== GREEN_LINE) {
    await graphPost(cfg, lineId, {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: cfg.whatsapp.staffTemplate,
        language: { code: cfg.whatsapp.staffTemplateLang },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: client.slice(0, 60) },
              { type: 'text', text: summary.replace(/\s+/g, ' ').slice(0, 900) },
            ],
          },
        ],
      },
    });
    return;
  }
  await sendText(cfg, lineId, to, `Almahy AI · ${client}\n${summary}`);
}
