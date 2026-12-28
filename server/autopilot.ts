import type { ServerConfig } from './config';
import { googleReady, recallReady, zoomReady } from './config';
import { botConversation, botState, botTranscript, pastBots, dismissBot, greetClient, handOverToTeam, publicOrigin, quietVoice, receptionistInstructions, resumeVoice, scheduleReceptionist, teamLink, tellPeople } from './recall';
import type { RecallJoin, TranscriptLine } from './recall';
import { loadTranscript, mongoReady, saveTranscript } from './mongo';
import { asksAboutRecord, callClientBrief, callClientNote, continueCheck, knownClients, startCheck, verifiedClient, verifiedFacts } from './clients';
import type { CheckStep } from './clients';
import { Storage } from './storage';
import { callProvider, providerReady } from './providers';
import { downloadIncoming, lineReady, markRead, notifyStaff, sendFile, sendText } from './whatsapp';
import { readChatFile, saveChatFile } from './chatFiles';
import { GREEN_LINE, GREEN_PER_CHAT_HOUR, greenAllow, greenReady } from './greenapi';
import { MEETING_LINE, cleanDraft, draftMeeting, meetingClients, uaeInputMs } from './meetingPlanner';
import { busyTimes, createEvent } from './google';
import { createMeeting, meetingSummary } from './zoom';
import {
  asksForNow,
  confirmText,
  findSlots,
  instantSlot,
  mentionsDayOrTime,
  offerText,
  pickSlot,
  searchWindow,
  slotLabel,
  uaeLocalIso,
} from './booking';
import { SheetWriter, findCases, sheetReady } from './sheets';
import type { CaseInfo } from './sheets';
import {
  DEFAULT_DATA,
  mergeSettings,
  TEAM_NAME,
  askAssistant,
  bestStaffRoute,
  clientConcepts,
  matchStaffRoute,
  syncStaffNumbers,
  wrapReply,
} from '../src/training/store';
import type { Decision, Lang, QA, TrainingData, WhatsAppRoute } from '../src/training/store';
import { askAssistantAi } from '../src/training/ai';
import type { ChatTurn, ModelCaller } from '../src/training/ai';
import { detectStyle } from '../src/training/language';
import type { Conversation, ConvMedia, ConvMessage, MeetingInfo, MeetingDraftResult, MeetingRecord, PastMeeting, Slot } from '../src/autopilot/types';

export interface Incoming {
  lineId: string;
  lineDisplay?: string;
  from: string;
  name?: string;
  messageId: string;
  type: string;
  text: string;
  /** A photo, video or PDF attached to this message. */
  file?: { name: string; mime: string; kind: ConvMedia['kind']; downloadUrl?: string; mediaId?: string };
}

const PENDING_SLOT_HOURS = 48;
/** Zoom usually has the AI summary ready a few minutes after the call; stop looking after two days. */
const SUMMARY_WAIT_MS = 5 * 60_000;
const SUMMARY_RETRY_MS = 10 * 60_000;
const SUMMARY_GIVE_UP_MS = 48 * 3600_000;
const RECORD_RETRY_MS = 60_000;

/** Joins consecutive words of the same speaker into one line. */
function transcriptText(lines: TranscriptLine[]): string {
  const turns: TranscriptLine[] = [];
  for (const l of lines) {
    const prev = turns[turns.length - 1];
    if (prev && prev.speaker === l.speaker) prev.text += ` ${l.text}`;
    else turns.push({ ...l });
  }
  const clock = (t: number) => {
    const sec = Math.floor(t);
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  };
  return turns.map((t) => `[${clock(t.at)}] ${t.speaker}: ${t.text}`).join('\n');
}

/** Whether two display names are likely the same person. */
function samePerson(a: string, b: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  return x === y || x.split(' ')[0] === y.split(' ')[0];
}

const mid = () => `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The per-chat safety limit, counted from saved messages so it also holds on the live website. */
function recentReplyLimit(conv: Conversation): string {
  const hourAgo = Date.now() - 3600_000;
  const sent = conv.messages.filter((m) => m.from === 'ai' && m.delivered !== false && Date.parse(m.at) > hourAgo).length;
  return sent >= GREEN_PER_CHAT_HOUR
    ? `this chat got ${GREEN_PER_CHAT_HOUR} automatic replies in the last hour (possibly an automated sender)`
    : '';
}

/** "Yes" / "sure" right after we asked whether they would like to book a meeting or call. */
function acceptsMeetingOffer(conv: Conversation, text: string): boolean {
  const last = [...conv.messages].reverse().find((m) => m.from === 'ai' || m.from === 'staff');
  if (!last || !/[?؟]/.test(last.text)) return false;
  if (!/book|meeting|zoom|consultation|appointment|call|موعد|اجتماع|استشارة|مكالمة/i.test(last.text)) return false;
  // The AI asked which day and time suit the client, and they answered with one.
  if (/day and time|preferred (day|time)|what time|اليوم والوقت|الوقت المناسب/i.test(last.text) && mentionsDayOrTime(text)) return true;
  return /^(yes|yeah|yep|yup|sure|ok|okay|please|yes please|sounds good|go ahead|why not|let'?s do it|نعم|ايوه|أيوه|اكيد|أكيد|تمام|ماشي|اوكي|موافق)(?=$|[\s.!,])/i.test(
    text.trim()
  );
}

/** We offered to set up a call "right now" and the client said yes. */
function acceptsCallNow(conv: Conversation, text: string): boolean {
  const last = [...conv.messages].reverse().find((m) => m.from === 'ai' || m.from === 'staff');
  return !!last && /right now|الآن/.test(last.text) && acceptsMeetingOffer(conv, text);
}

/** "Who will I meet?", "Is the call with an AI?": a question about who attends, not a request to book. */
function asksWhoAttends(text: string): boolean {
  const t = text.toLowerCase();
  const meeting = /\b(m(ee|e|ea)t(i?n?g)?|call|zoom|appointment|consultation|attend|join)\b|اجتماع|مكالمة|موعد|زوم/.test(t);
  if (!meeting) return false;
  return (
    /^(?:\W*\w+\W+){0,3}(who|whom)\s+(will|would|am|is|are|do|does|joins|attends|going|can)\b/.test(t) ||
    /\b(who|whom)\s+(will|would|is|am)\s+(be|attend|join|i|we)\b/.test(t) ||
    /\b(meet|meeting|speak|talk|call|zoom)\b.*\bwith (who|whom)\b/.test(t) ||
    /\b(is|are|will|am|do|does)\b.*\b(ai|a\.i|bot|robot|human|real (person|people|lawyer))\b/.test(t) ||
    /\b(ai|bot|robot)\b.*\bor\b/.test(t) ||
    /(من|مين) (سيكون|سيحضر|بيكون|راح يكون|معي|معاي)|مع (من|مين)|ذكاء اصطناعي|روبوت/.test(t)
  );
}

/** Greetings and "can we have a meeting now" words: a message made only of these says nothing about the case. */
const CHATTER =
  /\b(hi+|hello|hey|salam|dear|sir|madam|please|pls|plz|can|could|would|we|i|me|my|you|u|your|our|have|want|need|like|a|an|the|to|for|book|booking|set|up|arrange|meeting|meet|zoom|call|video|now|right|asap|today|immediately|in|on|with|lawyer|advocate|team|someone|consultation|appointment|yes|yeah|ok|okay|sure|is|it|possible|talk|speak|let'?s|let|us|do|link|send|join|again|there|hai)\b|مرحبا|السلام عليكم|اجتماع|موعد|الآن|الان|حالا|زوم|مكالمة|ممكن|أريد|اريد|نعم|محامي|فريق|فريقكم|استشارة|لو سمحت|من فضلك/gi;

/** Does the message say something about the matter itself (not just "hi" or "meeting now")? */
function aboutTheCase(text: string): boolean {
  const rest = text.replace(CHATTER, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return rest.split(/\s+/).filter((w) => w.length > 1).length >= 3;
}

/** What the client has told us about their matter so far. */
function caseDetailsOf(conv: Conversation): string {
  if (conv.caseDetails) return conv.caseDetails;
  return conv.messages
    .filter((m) => m.from === 'client' && !m.text.startsWith('[') && aboutTheCase(m.text))
    .slice(-3)
    .map((m) => m.text.replace(/\s+/g, ' ').trim())
    .join(' / ')
    .slice(0, 1000);
}

/** A booked call that has not finished yet. */
function activeMeeting(conv: Conversation): boolean {
  return !!conv.zoomJoinUrl && !!conv.meetingEndsAt && Date.parse(conv.meetingEndsAt) > Date.now();
}

/** A lawyer's "YES 1234" / "NO 1234" answer to a call request. */
function lawyerAnswer(text: string): { yes: boolean; code?: string } | null {
  const t = text.trim();
  const code = /\b(\d{4})\b/.exec(t)?.[1];
  const end = '(?=$|[\\s.!,\\d])';
  if (new RegExp(`^(yes|y|ok|okay|accept|approve|approved|sure|coming|no problem|نعم|موافق|اوكي|أوكي|تمام|ايوه|أيوه)${end}`, 'i').test(t)) {
    return { yes: true, code };
  }
  if (new RegExp(`^(no|n|not now|decline|reject|busy|can'?t|cannot|لا|مشغول|اعتذر|أعتذر)${end}`, 'i').test(t)) return { yes: false, code };
  return null;
}

export function withDefaults(data: TrainingData | null | undefined): TrainingData {
  if (!data) return DEFAULT_DATA;
  const settings = mergeSettings(data.settings);
  return {
    ...DEFAULT_DATA,
    ...data,
    glossary: data.glossary ?? [],
    examples: data.examples ?? [],
    whatsappRoutes: syncStaffNumbers(data.whatsappRoutes ?? []),
    settings,
  };
}

/** A staff reply is only kept as a general answer when it holds nothing specific to one client. */
export function reusableReason(text: string, clientName: string): string | null {
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) return 'it contains an email address';
  if (/\+?\d[\d\s-]{7,}\d/.test(text)) return 'it contains a phone or reference number';
  if (/\b\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\b/.test(text)) return 'it contains a date';
  if (/(aed|dhs|درهم)\s?\d|\d[\d,.]*\s?(aed|dhs|درهم)/i.test(text)) return 'it contains an amount';
  if (/\b(case|file|ref|invoice)\s*(no\.?|number|#)?\s*\d{2,}/i.test(text)) return 'it contains a case or invoice number';
  const names = clientName
    .split(/\s+/)
    .filter((n) => n.length >= 3)
    .map((n) => n.toLowerCase());
  if (names.some((n) => text.toLowerCase().includes(n))) return "it contains the client's name";
  return null;
}

function caseReply(cases: CaseInfo[], lang: Lang): string {
  const ar = lang === 'AR';
  const blocks = cases.slice(0, 3).map((c) => {
    const title = [c.reference, c.type].filter(Boolean).join(' · ');
    const lines = [
      title && (ar ? `القضية: ${title}` : `Case: ${title}`),
      c.status && (ar ? `• الحالة: ${c.status}` : `• Status: ${c.status}`),
      c.nextStep && (ar ? `• الخطوة التالية: ${c.nextStep}` : `• Next step: ${c.nextStep}`),
      c.nextHearing && (ar ? `• الجلسة القادمة: ${c.nextHearing}` : `• Next hearing: ${c.nextHearing}`),
      c.note,
    ].filter(Boolean);
    return lines.join('\n');
  });
  const lawyer = cases.find((c) => c.lawyer)?.lawyer;
  return ar
    ? `إليك آخر المستجدات:\n\n${blocks.join('\n\n')}\n\nإذا كان لديك أي سؤال، ${lawyer ? `فإن ${lawyer} وفريقنا` : 'فإن فريقنا'} في خدمتك.`
    : `Here is the latest on your matter:\n\n${blocks.join('\n\n')}\n\nIf you have any questions, ${lawyer ? `${lawyer} and the team are` : 'our team is'} happy to help.`;
}

export class Autopilot {
  private locks = new Map<string, Promise<unknown>>();
  private lastSheetError = 0;
  private lastSummaryError = 0;
  readonly sheets: SheetWriter;

  constructor(private getCfg: () => ServerConfig, readonly db: Storage) {
    this.sheets = new SheetWriter((msg) => {
      // One entry per 10 minutes is enough to notice a broken sheet without flooding the log.
      if (Date.now() - this.lastSheetError < 600_000) return;
      this.lastSheetError = Date.now();
      void this.db.log({ level: 'warning', text: `Google Sheet not updated: ${msg}` });
    });
  }

  async training(): Promise<TrainingData> {
    return withDefaults((await this.db.getTraining()).data);
  }

  /** Existing chats keep the staff WhatsApp number copied when the chat started. Update them when that number changes. */
  async refreshStaffPhones(data: TrainingData) {
    const routes = syncStaffNumbers(data.whatsappRoutes ?? []);
    const enabled = routes.filter((r) => r.enabled);
    for (const conv of await this.db.listConversations()) {
      if (conv.source === 'relevance') continue;
      const route = routes.find((r) => r.staffName === conv.staffName) ?? routes.find((r) => r.label === conv.lineLabel);
      if (!route) {
        // Their staff member was removed, or staff were added since the chat started.
        const next = enabled.length ? this.routeFor({ ...data, whatsappRoutes: routes }, conv.lineId, caseDetailsOf(conv)) : undefined;
        const name = next?.staffName ?? TEAM_NAME;
        if (conv.staffName === name) continue;
        conv.lineLabel = next?.label ?? 'WhatsApp';
        conv.staffName = name;
        conv.staffRole = next?.staffRole ?? '';
        conv.staffPhone = next?.staffPhone;
        conv.calendarId = next?.calendarId;
        await this.db.putConversation(conv);
        continue;
      }
      const phone = route.staffPhone?.trim() || '';
      if ((conv.staffPhone || '') === phone) continue;
      conv.staffPhone = phone || undefined;
      await this.db.putConversation(conv);
    }
  }

  /** One message at a time per conversation, so two quick messages never get crossed replies. */
  private withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.locks.get(key) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    this.locks.set(
      key,
      next.catch(() => undefined).finally(() => {
        if (this.locks.get(key) === next) this.locks.delete(key);
      })
    );
    return next;
  }

  private caller(): ModelCaller {
    const cfg = this.getCfg();
    return (provider, model, messages, agentId) => callProvider(cfg, provider, model, messages, agentId);
  }

  private routeFor(data: TrainingData, lineId: string, text: string): WhatsAppRoute | undefined {
    const enabled = data.whatsappRoutes.filter((r) => r.enabled);
    const id = lineId.replace(/^test-/, '');
    const byLine = enabled.find((r) => (r.phoneNumberId && r.phoneNumberId === id) || (lineId.startsWith('test-') && r.id === id));
    if (byLine) return byLine;
    const routed = matchStaffRoute(text, data);
    return enabled.find((r) => r.label === routed?.lineLabel) ?? enabled[enabled.length - 1];
  }

  private newConversation(data: TrainingData, msg: Incoming, test: boolean): Conversation {
    const route = this.routeFor(data, msg.lineId, msg.text);
    const now = new Date().toISOString();
    return {
      id: `${msg.lineId}:${msg.from}`,
      clientPhone: msg.from,
      clientName: msg.name ?? '',
      lineId: msg.lineId,
      lineLabel: route?.label ?? (msg.lineDisplay || 'WhatsApp'),
      staffName: route?.staffName ?? TEAM_NAME,
      staffRole: route?.staffRole ?? '',
      staffPhone: route?.staffPhone,
      calendarId: route?.calendarId,
      mode: 'ai',
      status: 'ai',
      lang: detectStyle(msg.text).replyLang,
      unread: 0,
      lastAt: now,
      createdAt: now,
      messages: [],
      seenIds: [],
      test,
    };
  }

  private push(conv: Conversation, m: Omit<ConvMessage, 'id' | 'at'>) {
    const at = new Date().toISOString();
    conv.messages.push({ ...m, id: mid(), at });
    conv.lastAt = at;
  }

  /** Sends (or, for test chats, only records) a reply from the assistant. */
  private async reply(conv: Conversation, text: string, kind: Decision['kind'], data: TrainingData, note?: string) {
    const cfg = this.getCfg();
    let delivered = true;
    let failure = '';
    if (!conv.test) {
      const green = conv.lineId === GREEN_LINE;
      const held = green ? greenAllow(conv.clientPhone) || recentReplyLimit(conv) : '';
      const delay = Math.max(0, Math.min(30, data.settings.replyDelaySec || 0));
      const waitMs = delay * 1000;
      if (!held && waitMs) await sleep(waitMs);
      if (held) {
        delivered = false;
        failure = `Held back for safety: ${held}. Please answer this client yourself.`;
        conv.status = 'needs_staff';
      } else if (!lineReady(cfg, conv.lineId)) {
        delivered = false;
        failure = 'Not sent: WhatsApp is not connected on the server.';
      } else {
        try {
          await sendText(cfg, conv.lineId, conv.clientPhone, text);
        } catch (e) {
          delivered = false;
          failure = `Not sent: ${(e as Error).message}`;
        }
      }
    }
    this.push(conv, { from: 'ai', text, kind, delivered, note: [note, failure].filter(Boolean).join(' · ') || undefined });
    // Save at once so the dashboard shows the reply while any staff alert is still being sent.
    await this.db.putConversation(conv);
    if (!delivered) {
      await this.db.log({ level: 'error', text: `Reply to ${conv.clientName || conv.clientPhone} failed. ${failure}`, convId: conv.id });
    }
  }

  /** Tells the responsible staff member, by WhatsApp, that a chat needs them. */
  private async tellStaff(conv: Conversation, data: TrainingData, summary: string) {
    const cfg = this.getCfg();
    const who = !conv.clientPhone ? conv.clientName : conv.clientName ? `${conv.clientName} (+${conv.clientPhone})` : `+${conv.clientPhone}`;
    if (!data.settings.notifyStaff || !data.whatsappRoutes.some((r) => r.enabled)) return;
    const lineId = conv.lineId === MEETING_LINE ? GREEN_LINE : conv.lineId;
    if (conv.test) {
      this.push(conv, { from: 'system', text: `Test chat: ${conv.staffName} would be notified. ${summary}` });
      return;
    }
    // A number added to the line after the chat started still counts.
    const staffPhone = conv.staffPhone || data.whatsappRoutes.find((r) => r.enabled && r.label === conv.lineLabel)?.staffPhone;
    if (!staffPhone || !lineReady(cfg, lineId)) {
      this.push(conv, {
        from: 'system',
        text: `${conv.staffName} could not be notified: ${!staffPhone ? 'no staff WhatsApp number on this line' : 'WhatsApp is not connected'}. ${summary}`,
      });
      return;
    }
    try {
      await notifyStaff(cfg, lineId, staffPhone, who, summary);
      this.push(conv, { from: 'system', text: `${conv.staffName} notified on WhatsApp. ${summary}` });
    } catch (e) {
      this.push(conv, { from: 'system', text: `Could not notify ${conv.staffName}: ${(e as Error).message}` });
      await this.db.log({ level: 'warning', text: `Staff notification failed for ${who}: ${(e as Error).message}`, convId: conv.id });
    }
  }

  async handleIncoming(msg: Incoming, opts: { test?: boolean } = {}): Promise<Conversation> {
    if (!opts.test) {
      const handled = await this.lawyerReply(msg);
      if (handled) return handled;
    }
    const id = `${msg.lineId}:${msg.from}`;
    return this.withLock(id, () => this.process(msg, !!opts.test));
  }

  /** A lawyer answered "YES 1234" or "NO 1234" to a Zoom call request on WhatsApp. */
  private async lawyerReply(msg: Incoming): Promise<Conversation | null> {
    const answer = lawyerAnswer(msg.text);
    const from = msg.from.replace(/\D/g, '');
    if (!answer || !from) return null;
    const data = await this.training();
    const phoneOf = (c: Conversation) =>
      (c.staffPhone || data.whatsappRoutes.find((r) => r.enabled && r.label === c.lineLabel)?.staffPhone || '').replace(/\D/g, '');
    const waiting = (await this.db.listConversations()).filter((c) => c.approval && !c.test && phoneOf(c) === from);
    if (!waiting.length) return null;
    const target = answer.code
      ? waiting.find((c) => c.approval?.code === answer.code)
      : waiting.length === 1
      ? waiting[0]
      : undefined;
    if (!target) {
      const list = waiting.map((c) => `${c.approval?.code}: ${c.clientName || `+${c.clientPhone}`}`).join('\n');
      await sendText(this.getCfg(), msg.lineId, from, `Which call? Reply YES or NO with its number:\n${list}`).catch(() => undefined);
      return waiting[0];
    }
    return this.resolveApproval(target.id, answer.yes ? 'approve' : 'decline', 'on WhatsApp');
  }

  private async process(msg: Incoming, test: boolean): Promise<Conversation> {
    const cfg = this.getCfg();
    const data = await this.training();
    const s = data.settings;
    const id = `${msg.lineId}:${msg.from}`;
    let conv = await this.db.getConversation(id);
    const isNew = !conv;
    if (!conv) conv = this.newConversation(data, msg, test);

    if (conv.seenIds.includes(msg.messageId)) return conv;
    conv.seenIds.push(msg.messageId);
    if (msg.name) conv.clientName = msg.name;
    conv.unread += 1;

    const text = msg.text.trim();
    let media: ConvMedia | undefined;
    let fileNote = '';
    if (msg.file && !test) {
      try {
        const bytes = await downloadIncoming(cfg, msg);
        media = await saveChatFile(cfg.dataDir, bytes, msg.file.mime, msg.file.name, cfg);
      } catch (e) {
        fileNote = `File not saved: ${(e as Error).message}`;
      }
    }
    this.push(conv, {
      from: 'client',
      text: text || media?.name || `[${msg.type} message]`,
      media,
      note: fileNote || undefined,
    });
    if (isNew) {
      void this.db.log({ level: 'info', text: `New chat from ${conv.clientName || '+' + conv.clientPhone} on ${conv.lineLabel}, assigned to ${conv.staffName}.`, convId: conv.id });
    }

    if (!test && msg.lineId && lineReady(cfg, msg.lineId)) {
      markRead(cfg, msg.lineId, msg.messageId, msg.from).catch(() => undefined);
    }

    // Show the incoming message in the dashboard before the answer is written.
    await this.db.putConversation(conv);

    try {
      await this.decide(conv, data, text, msg.type, media);
    } catch (e) {
      conv.status = 'needs_staff';
      this.push(conv, { from: 'system', text: `Autopilot error: ${(e as Error).message}` });
      await this.db.log({ level: 'error', text: `Autopilot error: ${(e as Error).message}`, convId: conv.id });
    }
    if (s.autopilotEnabled && conv.mode === 'ai' && conv.status !== 'needs_staff' && conv.status !== 'booked') {
      conv.status = 'ai';
    }
    await this.db.putConversation(conv);
    this.sheets.logConversation(cfg, conv);
    return conv;
  }

  private async decide(conv: Conversation, data: TrainingData, text: string, type: string, media?: ConvMedia) {
    const cfg = this.getCfg();
    const s = data.settings;
    const who = conv.clientName || `+${conv.clientPhone}`;

    if (!s.autopilotEnabled) {
      conv.status = 'needs_staff';
      await this.tellStaff(conv, data, `Autopilot is paused. New message: "${text.slice(0, 200)}"`);
      return;
    }
    if (conv.mode === 'staff') return;

    const lang: Lang = text ? detectStyle(text).replyLang : conv.lang;
    conv.lang = lang;

    if (media) {
      await this.tellStaff(
        conv,
        data,
        `${who} sent a ${media.kind === 'pdf' ? 'PDF' : media.kind}: ${media.name}${text ? `. Caption: ${text.slice(0, 160)}` : ''}`
      );
    }

    if (!text) {
      await this.reply(
        conv,
        lang === 'AR'
          ? media
            ? 'شكراً لك. استلمنا الملف، وسيراجعه المحامي المختص.'
            : 'شكراً لك. استلمنا رسالتك، وسيطّلع عليها المحامي المختص. للاستفسارات السريعة، يرجى كتابة سؤالك نصياً.'
          : media
          ? 'Thank you, we received your file and your lawyer will review it.'
          : 'Thank you, we have received it and your lawyer will review it. For quick questions, please type your message as text.',
        'greeting',
        data
      );
      conv.status = 'needs_staff';
      if (!media) await this.tellStaff(conv, data, `${who} sent a ${type} (attachment or voice note).`);
      return;
    }

    const clients = await knownClients(cfg);
    if (clients.length) {
      const step = continueCheck(conv, text, clients);
      if (step === 'stop') {
        conv.clientCheck = { status: 'failed', at: conv.clientCheck!.at, lang: conv.clientCheck!.lang, tries: conv.clientCheck!.tries };
      } else if (step) {
        conv.lang = step.check.lang;
        await this.applyCheck(conv, data, step, false);
        return;
      }
    }

    if (asksWhoAttends(text)) {
      const booked = Boolean(conv.approval || activeMeeting(conv) || conv.pendingSlots?.length || conv.awaitingDetails);
      if (s.zoomVoiceAgent && recallReady(this.getCfg())) {
        await this.reply(
          conv,
          lang === 'AR'
            ? `سيستقبلك مساعدنا الذكي في بداية المكالمة ليأخذ تفاصيل موضوعك، ثم يتابع معك فريقنا في ${s.firmName}.${booked ? '' : ' هل تحب أن أرتب لك مكالمة؟'}`
            : `Our AI assistant will welcome you at the start of the call and take the details of your matter, and our team at ${s.firmName} will follow up with you.${booked ? '' : ' Would you like me to arrange a call?'}`,
          'scheduling',
          data
        );
        return;
      }
      await this.reply(
        conv,
        lang === 'AR'
          ? `سيكون الاجتماع مع أحد أعضاء فريقنا في ${s.firmName}.${booked ? '' : ' هل تحب أن أرتب لك اجتماعاً مع فريقنا؟'}`
          : `Your meeting will be with a member of our team at ${s.firmName}.${booked ? '' : ' Would you like me to arrange a meeting with our team?'}`,
        'scheduling',
        data
      );
      return;
    }

    // The client is answering our question about what the case is about.
    if (conv.awaitingDetails) {
      const asked = conv.awaitingDetails;
      conv.awaitingDetails = undefined;
      const fresh = Date.now() - Date.parse(asked.at) < PENDING_SLOT_HOURS * 3600_000;
      if (fresh && aboutTheCase(text)) {
        conv.caseDetails = text.slice(0, 1000);
        this.assignLawyer(conv, data);
        if ((asked.instant || asksForNow(text)) && (await this.bookNow(conv, data))) return;
        await this.offerMeeting(conv, data, undefined, lang);
        return;
      }
      // They did not describe it; carry on without asking again.
      if (fresh) conv.caseDetails = '';
      if (fresh && asksForNow(text) && (await this.bookNow(conv, data))) return;
    }

    // The client is choosing one of the times we offered.
    if (conv.pendingSlots?.length && conv.pendingSince) {
      const fresh = Date.now() - Date.parse(conv.pendingSince) < PENDING_SLOT_HOURS * 3600_000;
      const chosen = fresh ? pickSlot(text, conv.pendingSlots) : undefined;
      if (chosen) {
        await this.requestCall(conv, data, chosen, { instant: false, afterHours: false });
        return;
      }
      if (fresh && asksForNow(text) && (await this.bookNow(conv, data))) return;
      // Otherwise the AI might answer "Done, you're booked" for a time that was never booked.
      if (fresh && mentionsDayOrTime(text)) {
        const list = offerText(conv.pendingSlots, lang);
        await this.reply(
          conv,
          lang === 'AR'
            ? `لا أستطيع تأكيد هذا الوقت تلقائياً، وسيتواصل معك فريقنا بخصوصه.\n\n${list}`
            : `I can't confirm that time automatically; our team will get back to you about it.\n\n${list}`,
          'scheduling',
          data
        );
        await this.tellStaff(conv, data, `${who} asked for a different time: "${text.slice(0, 200)}"`);
        return;
      }
      if (!fresh) {
        conv.pendingSlots = undefined;
        conv.pendingSince = undefined;
      }
    }

    const isFirst = !conv.messages.some((m) => m.from === 'ai' || m.from === 'staff');
    const history: ChatTurn[] = conv.messages
      .slice(0, -1)
      .filter((m) => m.from !== 'system')
      .slice(-8)
      .map((m) => ({ role: m.from === 'client' ? 'user' : 'assistant', content: m.text }));
    const local = askAssistant(text, data, isFirst);
    const aiReady = s.aiEnabled && providerReady(cfg, s.aiProvider);
    this.assignLawyer(conv, data);

    const verified = verifiedClient(conv, clients);
    const canCheck = clients.length > 0 && !verified && startCheck(conv, text, lang) !== null;
    const verifyFirst = async () => {
      const step = startCheck(conv, text, lang);
      if (step) await this.applyCheck(conv, data, step, isFirst);
      return Boolean(step);
    };
    if (canCheck && asksAboutRecord(text) && (await verifyFirst())) return;

    const askAi = () =>
      askAssistantAi(text, history, data, isFirst, local, {
        caller: this.caller(),
        allowSensitive: s.aiHandlesSensitive,
        offerCall: this.canOfferCall(conv, data),
        clientRecords: verified ? { facts: verifiedFacts(verified, lang) } : canCheck ? {} : undefined,
      });

    if (local.kind === 'greeting' && !aiReady) {
      await this.reply(conv, local.reply, 'greeting', data);
      return;
    }

    // "Any update on my case?" → answer from the Cases tab, matched by the client's WhatsApp number.
    const concepts = clientConcepts(text, data);
    const asksCase =
      concepts.has('#hearing') ||
      (concepts.has('#status') && !concepts.has('#invoice') && !concepts.has('#pay') && !concepts.has('#money'));
    if (asksCase && sheetReady(cfg)) {
      try {
        const cases = await findCases(cfg, conv.clientPhone);
        if (cases.length) {
          await this.reply(conv, wrapReply(caseReply(cases, lang), lang, data, isFirst), 'qa', data, 'From the Cases sheet');
          return;
        }
      } catch (e) {
        await this.db.log({ level: 'warning', text: `Case lookup failed: ${(e as Error).message}`, convId: conv.id });
      }
    }

    if (local.kind === 'escalated') {
      if (s.aiHandlesSensitive && aiReady) {
        try {
          const d = await askAi();
          if (d.verifyClient && (await verifyFirst())) return;
          if (d.kind === 'ai') {
            await this.reply(conv, d.reply, 'ai', data, 'Sensitive topic answered by AI');
            conv.status = 'needs_staff';
            await this.tellStaff(conv, data, `Sensitive topic answered automatically, please follow up: "${text.slice(0, 200)}"`);
            return;
          }
        } catch (e) {
          await this.db.log({ level: 'warning', text: `AI unavailable, used standard hand-over: ${(e as Error).message}`, convId: conv.id });
        }
      }
      this.assignLawyer(conv, data);
      await this.reply(conv, this.withCallOffer(conv, data, local.reply), 'escalated', data);
      conv.status = 'needs_staff';
      await this.tellStaff(conv, data, `Needs a lawyer: "${text.slice(0, 200)}"`);
      return;
    }

    // A taught answer about meetings (e.g. "we can meet on Zoom") must not stop an actual request from being booked.
    const wantsMeeting =
      local.kind === 'scheduling' ||
      (local.kind === 'qa' &&
        ((concepts.has('#meeting') && !/\b(i|we)('ll|\s+will|\s+shall|\s+am going to)\s+(call|ring|phone)\b/i.test(text)) ||
          (concepts.has('#book') && concepts.has('#consultation') && !/^\s*(how|where|what|كيف|أين|اين)(\s|$)/i.test(text)))) ||
      acceptsMeetingOffer(conv, text);
    if (wantsMeeting) {
      if (await this.alreadyArranged(conv, data)) return;
      const instant = asksForNow(text) || acceptsCallNow(conv, text);
      // First find out what it is about, so the right lawyer is asked and briefed.
      if (conv.caseDetails === undefined && !caseDetailsOf(conv)) {
        conv.awaitingDetails = { instant, at: new Date().toISOString() };
        const first = conv.clientName.split(/\s+/)[0];
        await this.reply(
          conv,
          lang === 'AR'
            ? 'بكل سرور. سأرتب لك اجتماعاً مع فريقنا. ممكن تخبرني باختصار عن موضوعك حتى نجهز الفريق المناسب؟'
            : `Of course${first ? `, ${first}` : ''}. I'll arrange a meeting with our team. Could you tell me briefly what it's about, so the right people are ready for you?`,
          'scheduling',
          data,
          'Asked for the case details'
        );
        return;
      }
      this.assignLawyer(conv, data);
      if (instant && (await this.bookNow(conv, data))) return;
      await this.offerMeeting(conv, data, local, lang);
      return;
    }

    // A later hello or "how are you" should follow the conversation, not repeat the first welcome.
    if (local.kind === 'greeting') {
      if (aiReady && !isFirst) {
        try {
          const d = await askAi();
          if (d.kind === 'ai') {
            await this.reply(conv, d.reply, 'ai', data);
            return;
          }
        } catch (e) {
          await this.db.log({
            level: 'warning',
            text: `AI unavailable, answered from the message itself: ${(e as Error).message}`,
            convId: conv.id,
          });
        }
      }
      await this.reply(conv, local.reply, 'greeting', data);
      return;
    }

    // A clearly matching taught answer is sent as it is. Looser matches and document passages go to the AI,
    // which reads the whole conversation and still has every taught answer to draw on.
    const taught = local.kind === 'qa' || local.kind === 'document';
    // A one-word follow-up such as "and the cost?" depends on what was said before.
    const followUp =
      (concepts.size <= 1 || (concepts.has('#cost') && concepts.size <= 2)) &&
      history.some((h) => h.role === 'user' && clientConcepts(h.content, data).size > 0);
    // Long answers read better when the AI picks out the part the client asked about.
    const long = (local.matchedAnswer?.length ?? 0) > 220;
    const clearMatch =
      local.kind === 'qa' && local.confidence >= 0.8 && !followUp && !long && !local.sourceLabel?.startsWith('Example:');
    if (taught && (!aiReady || clearMatch || s.autoReplyMode === 'taught')) {
      await this.reply(conv, local.reply, local.kind, data);
      return;
    }

    if (aiReady) {
      try {
        const d = await askAi();
        if (d.verifyClient && (await verifyFirst())) return;
        if (d.kind === 'ai' && !(local.kind === 'unknown' && s.autoReplyMode === 'taught')) {
          await this.reply(conv, d.reply, 'ai', data);
          if (asksCase && concepts.has('#case')) {
            conv.status = 'needs_staff';
            await this.tellStaff(conv, data, `Client asked for a case update: "${text.slice(0, 200)}"`);
            await this.db.putConversation(conv);
          }
          return;
        }
        if (d.kind === 'escalated') {
          this.assignLawyer(conv, data);
          await this.reply(conv, this.withCallOffer(conv, data, d.reply), 'escalated', data);
          conv.status = 'needs_staff';
          await this.tellStaff(conv, data, `Needs a lawyer: "${text.slice(0, 200)}"`);
          return;
        }
      } catch (e) {
        await this.db.log({ level: 'warning', text: `AI unavailable, used taught answers only: ${(e as Error).message}`, convId: conv.id });
      }
    }

    if (taught) {
      await this.reply(conv, local.reply, local.kind, data);
      return;
    }

    this.assignLawyer(conv, data);
    await this.reply(conv, this.withCallOffer(conv, data, local.reply), 'unknown', data);
    conv.status = 'needs_staff';
    await this.tellStaff(conv, data, `No approved answer yet: "${text.slice(0, 200)}"`);
  }

  private async applyCheck(conv: Conversation, data: TrainingData, step: CheckStep, isFirst: boolean) {
    conv.clientCheck = step.check;
    const note = step.check.status === 'verified' ? 'Verified existing client' : 'Checking whether this is an existing client';
    await this.reply(conv, wrapReply(step.reply, step.check.lang, data, isFirst), 'qa', data, note);
    if (step.alert) {
      this.push(conv, { from: 'system', text: step.alert });
      conv.status = 'needs_staff';
      await this.tellStaff(conv, data, step.alert);
    }
  }

  /** When the AI cannot help further, offer a Zoom call with the lawyer straight away. */
  private withCallOffer(conv: Conversation, data: TrainingData, reply: string): string {
    if (!this.canOfferCall(conv, data) || /zoom/i.test(reply)) return reply;
    return conv.lang === 'AR'
      ? `${reply}\n\nإذا أحببت، أستطيع ترتيب مكالمة Zoom مع فريقنا الآن لتناقش الموضوع مباشرة. هل يناسبك ذلك؟`
      : `${reply}\n\nIf you like, I can set up a Zoom call with our team right now so you can talk it through. Would that help?`;
  }

  private canOfferCall(conv: Conversation, data: TrainingData): boolean {
    return data.settings.autoBook && (conv.test || zoomReady(this.getCfg())) && !conv.approval && !activeMeeting(conv);
  }

  /** Routes the chat to the lawyer whose case keywords match what the client described. */
  private assignLawyer(conv: Conversation, data: TrainingData) {
    const details = caseDetailsOf(conv);
    const route = details ? bestStaffRoute(details, data) : undefined;
    if (!route || route.label === conv.lineLabel) return;
    conv.lineLabel = route.label;
    conv.staffName = route.staffName;
    conv.staffRole = route.staffRole;
    conv.staffPhone = route.staffPhone;
    conv.calendarId = route.calendarId;
    this.push(conv, {
      from: 'system',
      text: `Suggested ${route.staffName}${route.staffRole ? `, ${route.staffRole}` : ''} for this case, based on their case types and profile.`,
    });
  }

  /** A call is already being arranged or booked: say so instead of creating another meeting. */
  private async alreadyArranged(conv: Conversation, data: TrainingData): Promise<boolean> {
    const ar = conv.lang === 'AR';
    if (conv.approval) {
      await this.reply(
        conv,
        ar
          ? 'ما زلت بانتظار تأكيد فريقنا. سأرسل لك رابط Zoom هنا خلال دقائق قليلة.'
          : "I'm just waiting for our team to confirm. I'll send the Zoom link here in a few minutes.",
        'scheduling',
        data
      );
      return true;
    }
    if (!activeMeeting(conv) || !conv.zoomJoinUrl) return false;
    const started = conv.meetingStartsAt ? Date.parse(conv.meetingStartsAt) <= Date.now() + 5 * 60_000 : true;
    const when = conv.meetingStartsAt ? slotLabel(Date.parse(conv.meetingStartsAt), conv.lang) : '';
    await this.reply(
      conv,
      ar
        ? started
          ? `اجتماع Zoom مع فريقنا جاهز، يمكنك الانضمام الآن:\n${conv.zoomJoinUrl}`
          : `اجتماعك مع فريقنا على Zoom محجوز ${when}:\n${conv.zoomJoinUrl}`
        : started
        ? `Your Zoom call with our team is ready, you can join now:\n${conv.zoomJoinUrl}`
        : `Your Zoom call with our team is booked for ${when}:\n${conv.zoomJoinUrl}`,
      'scheduling',
      data,
      'Existing meeting link sent again'
    );
    return true;
  }

  private async offerMeeting(conv: Conversation, data: TrainingData, local: Decision | undefined, lang: Lang) {
    const cfg = this.getCfg();
    const s = data.settings;
    const calendarId = conv.calendarId || cfg.google.calendarId;
    // Zoom alone is enough: without Google Calendar, times are offered from working hours and no event is added.
    const canBook = s.autoBook && (conv.test || zoomReady(cfg));
    const useCalendar = !conv.test && googleReady(cfg) && Boolean(calendarId);
    const handOver =
      local?.kind === 'scheduling'
        ? local.reply
        : lang === 'AR'
        ? 'ممتاز، سيتواصل معك فريقنا قريباً لتأكيد موعد مناسب.'
        : "Great, I'll ask the team to confirm a time with you shortly.";

    if (!canBook) {
      await this.reply(conv, handOver, 'scheduling', data);
      conv.status = 'needs_staff';
      await this.tellStaff(conv, data, 'The client would like a meeting. Please arrange a time.');
      return;
    }

    try {
      const win = searchWindow(s);
      const busy = useCalendar ? await busyTimes(cfg, calendarId, win.from, win.to) : [];
      const slots = findSlots(s, busy, lang);
      if (!slots.length) {
        await this.reply(
          conv,
          lang === 'AR'
            ? 'لا توجد مواعيد متاحة مع فريقنا خلال الأيام القادمة. سيتواصل معك فريقنا لتحديد موعد مناسب.'
            : 'Our team is fully booked for the coming days. They will contact you to arrange a suitable time.',
          'scheduling',
          data
        );
        conv.status = 'needs_staff';
        await this.tellStaff(conv, data, 'Meeting requested but no free times were found. Please arrange one.');
        return;
      }
      conv.pendingSlots = slots;
      conv.pendingSince = new Date().toISOString();
      await this.reply(
        conv,
        offerText(slots, lang),
        'scheduling',
        data,
        useCalendar ? 'Times offered from the calendar' : 'Times offered from working hours (no calendar connected)'
      );
    } catch (e) {
      await this.db.log({ level: 'error', text: `Calendar check failed: ${(e as Error).message}`, convId: conv.id });
      await this.reply(conv, handOver, 'scheduling', data);
      conv.status = 'needs_staff';
      await this.tellStaff(conv, data, `Meeting requested, automatic booking failed (${(e as Error).message}).`);
    }
  }

  /** "Can we meet now?": books a Zoom call starting in about two minutes. Outside working hours only with the AI receptionist. */
  private async bookNow(conv: Conversation, data: TrainingData): Promise<boolean> {
    const cfg = this.getCfg();
    const s = data.settings;
    if (!s.autoBook || !(conv.test || zoomReady(cfg))) return false;
    const { slot, inHours } = instantSlot(s, conv.lang);
    if (!inHours && !(s.zoomVoiceAgent && recallReady(cfg))) return false;
    await this.requestCall(conv, data, slot, { instant: true, afterHours: !inHours });
    return true;
  }

  /** Asks the lawyer on WhatsApp to accept the call before the Zoom link is created; see resolveApproval. */
  private async requestCall(conv: Conversation, data: TrainingData, slot: Slot, opts: { instant: boolean; afterHours: boolean }) {
    const s = data.settings;
    if (!s.lawyerApproval || !data.whatsappRoutes.some((r) => r.enabled)) {
      await this.book(conv, data, slot, opts);
      return;
    }
    const staffPhone = conv.staffPhone || data.whatsappRoutes.find((r) => r.enabled && r.label === conv.lineLabel)?.staffPhone;
    if (!conv.test && (!s.notifyStaff || !staffPhone || !lineReady(this.getCfg(), conv.lineId))) {
      // Nobody can be asked, so do not keep the client waiting for an answer that cannot come.
      this.push(conv, {
        from: 'system',
        text: `${conv.staffName} could not be asked to accept the call (${
          staffPhone ? 'WhatsApp alerts are off or not connected' : 'no WhatsApp number saved for them'
        }), so it was set up straight away.`,
      });
      await this.book(conv, data, slot, opts);
      return;
    }
    const wait = Math.max(1, Math.min(60, Math.round(s.approvalWaitMin || 5)));
    const code = String(1000 + Math.floor(Math.random() * 9000));
    conv.pendingSlots = undefined;
    conv.pendingSince = undefined;
    conv.approval = {
      code,
      slot,
      instant: opts.instant,
      afterHours: opts.afterHours,
      askedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + wait * 60_000).toISOString(),
    };
    conv.status = 'needs_staff';
    const first = conv.clientName.split(/\s+/)[0];
    await this.reply(
      conv,
      conv.lang === 'AR'
        ? `شكراً${first ? ` ${first}` : ''}. أرسلت التفاصيل إلى فريقنا وطلبت تأكيد المكالمة${
            opts.instant ? '' : ` (${slot.label})`
          }. سأرسل لك رابط Zoom هنا خلال ${wait} دقائق.`
        : `Thanks${first ? ` ${first}` : ''}. I've passed your details to our team and asked them to confirm the call${
            opts.instant ? '' : ` for ${slot.label}`
          }. I'll send you the Zoom link here within ${wait} minutes.`,
      'scheduling',
      data,
      `Waiting for ${conv.staffName} to accept (request ${code})`
    );
    const details = caseDetailsOf(conv);
    const lines = [`Zoom call request ${code}`, `When: ${opts.instant ? 'NOW' : slot.label} (UAE)`];
    if (details) lines.push(`Case: ${details.slice(0, 500)}`);
    lines.push(
      '',
      `Reply YES ${code} to take the call, or NO ${code} if you can't. With no reply in ${wait} minutes, ${
        s.zoomVoiceAgent && recallReady(this.getCfg())
          ? 'the AI receptionist takes the call and you get the notes.'
          : 'the client is told the team will contact them.'
      }`
    );
    await this.tellStaff(conv, data, lines.join('\n'));
  }

  /** The lawyer accepted or declined the call, or did not answer in time. Unaccepted calls go to the AI receptionist. */
  async resolveApproval(convId: string, decision: 'approve' | 'decline' | 'timeout', via: string) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error('Conversation not found.');
      const req = conv.approval;
      if (!req) return conv;
      conv.approval = undefined;
      const data = await this.training();
      const who = conv.clientName || `+${conv.clientPhone}`;
      const away = decision !== 'approve';
      const aiTakes = away && data.settings.zoomVoiceAgent && recallReady(cfg);
      const instead = aiTakes ? ' The AI receptionist takes the call instead.' : '';
      this.push(conv, {
        from: 'system',
        text:
          decision === 'approve'
            ? `${conv.staffName} accepted the Zoom call ${via}.`
            : decision === 'decline'
            ? `${conv.staffName} declined the Zoom call ${via}.${instead}`
            : `${conv.staffName} did not answer within ${data.settings.approvalWaitMin} minutes.${instead}`,
      });
      // A time that passed while we waited becomes a call starting now.
      let { slot, instant, afterHours } = req;
      if (Date.parse(slot.start) < Date.now() + 60_000) {
        const now = instantSlot(data.settings, conv.lang);
        slot = now.slot;
        instant = true;
        afterHours = !now.inHours;
      }
      if (aiTakes) {
        await this.book(conv, data, slot, { instant, afterHours, lawyerAway: true });
      } else if (away) {
        // Nobody would be in the call: do not send the client into an empty meeting.
        await this.reply(
          conv,
          conv.lang === 'AR'
            ? 'فريقنا غير متاح لمكالمة الآن. لديهم تفاصيل موضوعك وسيتواصلون معك هنا قريباً لترتيب موعد مناسب.'
            : "Our team isn't available for a call right now. They have your details and will contact you here shortly to arrange a time.",
          'scheduling',
          data
        );
        conv.status = 'needs_staff';
        await this.tellStaff(conv, data, `Please contact ${who}: the Zoom call was not set up because nobody accepted it.`);
      } else {
        await this.book(conv, data, slot, { instant });
      }
      await this.db.putConversation(conv);
      this.sheets.logConversation(cfg, conv);
      return conv;
    });
  }

  /** Call requests nobody answered in time are resolved. */
  async expireApprovals() {
    const now = Date.now();
    for (const c of await this.db.listConversations()) {
      if (!c.approval || Date.parse(c.approval.expiresAt) > now) continue;
      await this.resolveApproval(c.id, 'timeout', 'in time').catch((e: Error) =>
        this.db.log({ level: 'error', text: `Call request for ${c.clientName || c.clientPhone} failed: ${e.message}`, convId: c.id })
      );
    }
  }

  /** Staff pressed "Zoom call" in the chat: book it now or at a chosen time. */
  async startZoom(convId: string, opts: { startMs?: number; ai?: boolean }) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error('Conversation not found.');
      if (!conv.test && !zoomReady(cfg)) throw new Error('Connect Zoom on the Connections page first.');
      if (opts.ai && !recallReady(cfg)) throw new Error('Connect Recall.ai on the Connections page first, or untick the AI receptionist.');
      const data = await this.training();
      const s = data.settings;
      let slot: Slot;
      if (opts.startMs) {
        const minutes = Math.max(15, s.slotMinutes || 30);
        slot = {
          start: new Date(opts.startMs).toISOString(),
          end: new Date(opts.startMs + minutes * 60_000).toISOString(),
          label: slotLabel(opts.startMs, conv.lang),
        };
      } else {
        slot = instantSlot(s, conv.lang).slot;
      }
      await this.book(conv, data, slot, { instant: !opts.startMs, manual: true, ai: opts.ai });
      await this.db.putConversation(conv);
      this.sheets.logConversation(cfg, conv);
      return conv;
    });
  }

  /** Meetings page: the AI reads what staff wrote and prepares the meeting. */
  async planMeeting(text: string, previous?: unknown): Promise<MeetingDraftResult> {
    return draftMeeting(this.getCfg(), await this.training(), await this.db.listConversations(), text, previous);
  }

  /** Meetings page: creates the Zoom meeting staff confirmed. */
  async createPlannedMeeting(raw: unknown, sendWhatsApp: boolean, ai?: boolean): Promise<{ meeting: MeetingInfo; sent: boolean; problem?: string }> {
    const cfg = this.getCfg();
    if (!zoomReady(cfg)) throw new Error('Connect Zoom on the Connections page first.');
    if (ai && !recallReady(cfg)) throw new Error('Connect Recall.ai on the Connections page first, or untick the AI receptionist.');
    const data = await this.training();
    const d = cleanDraft(raw, data);
    if (!d.clientName) throw new Error('Add the client’s name.');
    const typedPhone = (raw as { clientPhone?: unknown } | null)?.clientPhone;
    if (typeof typedPhone === 'string' && typedPhone.trim() && !d.clientPhone) {
      throw new Error('Enter the WhatsApp number with its country code, e.g. +971 50 000 0000.');
    }
    const startMs = uaeInputMs(d.start);
    if (!Number.isFinite(startMs)) throw new Error('Pick the date and time.');
    if (startMs < Date.now() - 5 * 60_000 || startMs > Date.now() + 180 * 86400_000) throw new Error('Pick a time from now up to 6 months ahead.');
    if (sendWhatsApp && !d.clientPhone) throw new Error('Add the client’s WhatsApp number to send them the link.');

    const all = meetingClients(await this.db.listConversations());
    const route = data.whatsappRoutes.find((r) => r.enabled && r.id === d.staffId);
    const existing =
      all.find((c) => c.id === d.convId && (!d.clientPhone || c.clientPhone === d.clientPhone)) ??
      (d.clientPhone ? all.find((c) => c.clientPhone === d.clientPhone) : undefined);
    const lineId = greenReady(cfg) ? GREEN_LINE : route?.phoneNumberId || data.whatsappRoutes.find((r) => r.phoneNumberId)?.phoneNumberId || GREEN_LINE;
    const id = existing?.id ?? (d.clientPhone ? `${lineId}:${d.clientPhone}` : `${MEETING_LINE}:${Date.now().toString(36)}`);

    return this.withLock(id, async () => {
      const conv =
        (await this.db.getConversation(id)) ??
        this.newConversation(
          data,
          { lineId: d.clientPhone ? lineId : MEETING_LINE, from: id.slice(id.indexOf(':') + 1), name: d.clientName, messageId: '', type: 'text', text: d.agenda },
          false
        );
      if (conv.lineId === MEETING_LINE) conv.clientPhone = '';
      if (!conv.clientName) conv.clientName = d.clientName;
      if (route) {
        conv.lineLabel = route.label;
        conv.staffName = route.staffName;
        conv.staffRole = route.staffRole;
        conv.staffPhone = route.staffPhone;
        conv.calendarId = route.calendarId;
      }
      conv.lang = d.lang;
      if (!conv.caseDetails && (d.notes || d.agenda)) conv.caseDetails = (d.notes || d.agenda).slice(0, 1000);
      const slot: Slot = {
        start: new Date(startMs).toISOString(),
        end: new Date(startMs + d.minutes * 60_000).toISOString(),
        label: slotLabel(startMs, conv.lang),
      };
      const brief = { title: d.title || `Meeting with ${d.clientName}`, agenda: d.agenda, notes: d.notes };
      const before = conv.messages.length;
      await this.book(conv, data, slot, { manual: true, brief, quiet: !sendWhatsApp, ai });
      conv.approval = undefined;
      conv.awaitingDetails = undefined;
      await this.db.putConversation(conv);
      if (conv.lineId !== MEETING_LINE) this.sheets.logConversation(cfg, conv);
      const invite = conv.messages.slice(before).find((m) => m.from === 'ai');
      const sent = Boolean(invite && invite.delivered !== false);
      const meeting = (await this.meetings()).find((m) => m.convId === conv.id && !m.past);
      if (!meeting) throw new Error('The meeting was created but could not be loaded. Refresh the page.');
      return { meeting, sent, problem: sendWhatsApp && !sent ? invite?.note || 'The WhatsApp message was not sent.' : undefined };
    });
  }

  private async book(
    conv: Conversation,
    data: TrainingData,
    slot: Slot,
    /** quiet: create the meeting without messaging the client. */
    opts: {
      instant?: boolean;
      manual?: boolean;
      quiet?: boolean;
      brief?: Conversation['meetingBrief'];
      ai?: boolean;
      afterHours?: boolean;
      lawyerAway?: boolean;
    } = {}
  ) {
    const cfg = this.getCfg();
    const s = data.settings;
    const minutes = Math.round((Date.parse(slot.end) - Date.parse(slot.start)) / 60_000);
    const who = conv.clientName || `+${conv.clientPhone}`;
    const lang = conv.lang;
    const receptionist = (opts.ai ?? s.zoomVoiceAgent) && recallReady(cfg);
    let agentNote = '';

    try {
      let joinUrl = 'https://zoom.us/j/0000000000 (test booking: nothing was created)';
      if (!conv.test) {
        const prev: PastMeeting | undefined =
          conv.zoomMeetingId && conv.meetingEndsAt
            ? {
                zoomMeetingId: conv.zoomMeetingId,
                start: conv.meetingStartsAt ?? new Date(Date.parse(conv.meetingEndsAt) - 30 * 60_000).toISOString(),
                end: conv.meetingEndsAt,
                joinUrl: conv.zoomJoinUrl ?? `https://zoom.us/j/${conv.zoomMeetingId}`,
                botId: conv.recallBotId,
                brief: conv.meetingBrief,
                record: conv.meetingRecord,
              }
            : undefined;
        // The office Zoom account runs one meeting at a time: an AI still sitting in this chat's previous call
        // would keep that call open and block the new one.
        if (conv.recallBotId && recallReady(cfg)) {
          await dismissBot(cfg, conv.recallBotId).catch(() => undefined);
          conv.recallBotId = undefined;
        }
        const meeting = await createMeeting(
          cfg,
          `${s.firmName}: ${opts.brief?.title || `consultation with ${who}`}`,
          uaeLocalIso(Date.parse(slot.start)),
          minutes,
          receptionist,
          opts.brief?.agenda ?? ''
        );
        joinUrl = meeting.joinUrl;
        if (prev) conv.meetingHistory = [...(conv.meetingHistory ?? []).filter((p) => p.zoomMeetingId !== prev.zoomMeetingId), prev].slice(-50);
        conv.zoomMeetingId = meeting.id;
        conv.zoomMeetingUuid = meeting.uuid || undefined;
        conv.meetingStartsAt = slot.start;
        conv.meetingEndsAt = slot.end;
        conv.zoomJoinUrl = joinUrl;
        conv.meetingSummary = meeting.aiSummary ? 'pending' : undefined;
        conv.summaryCheckedAt = undefined;
        conv.meetingRecord = undefined;
        conv.recallGreeted = undefined;
        conv.meetingTeam = undefined;
        conv.meetingPeople = undefined;
        conv.meetingHandedOver = undefined;
        const calendarId = conv.calendarId || cfg.google.calendarId;
        if (googleReady(cfg) && calendarId) await createEvent(cfg, calendarId, {
          summary: `Client meeting: ${who}`,
          description: `${opts.brief ? 'Created from the dashboard.' : `Booked automatically by ${s.assistantName}.`}\nClient: ${who}${
            conv.clientPhone ? `\nWhatsApp: +${conv.clientPhone}` : ''
          }\nLine: ${conv.lineLabel}\nZoom: ${joinUrl}${opts.brief?.agenda ? `\n\nAgenda:\n${opts.brief.agenda}` : ''}${
            opts.brief?.notes ? `\n\nAbout the client:\n${opts.brief.notes}` : ''
          }`,
          start: uaeLocalIso(Date.parse(slot.start)),
          end: uaeLocalIso(Date.parse(slot.end)),
          location: joinUrl,
        });
        conv.meetingBrief = opts.brief;
        if (receptionist) {
          try {
            await this.sendReceptionist(conv, data, Date.parse(slot.start), slot.label, opts);
            // The AI's own notes replace Zoom's summary.
            conv.meetingSummary = undefined;
            agentNote = 'AI receptionist booked to join the call';
          } catch (e) {
            this.push(conv, { from: 'system', text: `The AI receptionist could not be booked for this call: ${(e as Error).message}` });
            await this.db.log({ level: 'warning', text: `AI receptionist not booked: ${(e as Error).message}`, convId: conv.id });
          }
        }
      } else {
        conv.meetingStartsAt = slot.start;
        conv.meetingEndsAt = slot.end;
        conv.zoomJoinUrl = joinUrl;
        if (receptionist) agentNote = 'Test chat: the AI receptionist would join the call';
      }
      conv.meetingBrief = opts.brief;
      conv.pendingSlots = undefined;
      conv.pendingSince = undefined;
      conv.status = 'booked';
      const briefText = opts.brief
        ? [opts.brief.agenda && `Agenda:\n${opts.brief.agenda}`, opts.brief.notes && `About the client:\n${opts.brief.notes}`].filter(Boolean).join('\n\n')
        : '';
      if (opts.brief) {
        this.push(conv, {
          from: 'system',
          text: `Zoom meeting created from the dashboard for ${slot.label} (UAE): ${opts.brief.title}\n${joinUrl}${briefText ? `\n\n${briefText}` : ''}`,
        });
      }
      const alone = opts.lawyerAway || opts.afterHours;
      const aiText =
        lang === 'AR'
          ? `سيستقبلك مساعدنا الذكي ${opts.instant ? 'خلال دقيقة' : 'في بداية الاجتماع'} ليأخذ تفاصيل موضوعك، ${
              alone ? 'وسيتابع معك فريقنا على واتساب.' : 'ويمكن لأحد أعضاء فريقنا الانضمام إليك.'
            }`
          : `Our AI assistant will welcome you ${opts.instant ? 'within a minute' : 'when the call starts'} and take the details of your matter, and ${
              alone ? 'our team will follow up with you on WhatsApp.' : 'a member of our team may join you.'
            }`;
      const nowText = !opts.instant
        ? ''
        : agentNote
        ? lang === 'AR'
          ? `يمكنك الانضمام إلى اجتماع Zoom الآن:\n${joinUrl}\n\n${aiText}`
          : `You can join the Zoom call now:\n${joinUrl}\n\n${aiText}`
        : lang === 'AR'
        ? `يمكنك الانضمام إلى اجتماع Zoom مع فريقنا الآن:\n${joinUrl}\n\nأبلغنا فريقنا وسينضم إليك أحد أعضائه في أقرب وقت.`
        : `You can join the Zoom call with our team now:\n${joinUrl}\n\nWe have let our team know, and a member of the team will join you as soon as possible.`;
      if (!opts.quiet) {
        await this.reply(
          conv,
          nowText || confirmText(slot, joinUrl, lang, agentNote ? aiText : ''),
          'scheduling',
          data,
          [opts.manual ? 'Meeting created from the dashboard' : 'Meeting booked automatically', agentNote].filter(Boolean).join(' · ')
        );
      }
      await this.db.log({ level: 'success', text: `Meeting booked: ${who} with ${conv.staffName}, ${slot.label}.`, convId: conv.id });
      this.sheets.logBooking(cfg, conv, slot.label, minutes, joinUrl);
      const team = conv.recallBotId && conv.zoomMeetingId ? `${await publicOrigin(cfg)}${teamLink(cfg, conv.id, conv.zoomMeetingId)}` : '';
      await this.tellStaff(
        conv,
        data,
        `${opts.instant && !opts.manual ? 'URGENT: the client asked to talk NOW. Zoom call starting' : 'New meeting booked for'} ${slot.label} (UAE). ${
          team ? `Your team link: ${team}\nThe AI receptionist joins first and takes the details. Use this link so it knows you are from our team.` : `Zoom: ${joinUrl}`
        }${
          briefText && conv.staffPhone ? `\n\n${briefText.slice(0, 1200)}` : ''
        }`
      );
    } catch (e) {
      // Staff started this from the dashboard: show them the error instead of messaging the client.
      if (opts.manual) throw e;
      conv.status = 'needs_staff';
      await this.reply(
        conv,
        lang === 'AR'
          ? 'تعذّر إتمام الحجز تلقائياً. سيتواصل معك فريقنا قريباً لتأكيد الموعد.'
          : 'I could not complete the booking automatically. Our team will contact you shortly to confirm the time.',
        'scheduling',
        data
      );
      await this.db.log({ level: 'error', text: `Booking failed: ${(e as Error).message}`, convId: conv.id });
      await this.tellStaff(conv, data, `Booking for ${slot.label} failed (${(e as Error).message}). Please book manually.`);
    }
  }

  private async sendReceptionist(
    conv: Conversation,
    data: TrainingData,
    startMs: number,
    label: string,
    opts: { afterHours?: boolean; lawyerAway?: boolean } = {}
  ) {
    conv.recallBotId = await scheduleReceptionist(this.getCfg(), {
      meetingUrl: conv.zoomJoinUrl ?? '',
      startMs,
      botName: `${data.settings.assistantName} (AI)`,
      instructions: receptionistInstructions(data, conv, label, {
        afterHours: opts.afterHours,
        lawyerAway: opts.lawyerAway,
        clientCheck: callClientBrief(conv, await knownClients(this.getCfg())),
      }),
      convId: conv.id,
    });
    conv.recallGreeted = undefined;
    conv.meetingPeople = undefined;
    conv.meetingHandedOver = undefined;
    conv.meetingRecord = { status: 'pending' };
  }

  /** Meetings page: sends the AI receptionist into a meeting that was booked without it. */
  async addReceptionist(convId: string, existingBotId?: string) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      if (!recallReady(cfg)) throw new Error('Connect Recall.ai on the Connections page first.');
      const conv = await this.db.getConversation(convId);
      if (!conv?.zoomJoinUrl || !conv.meetingEndsAt) throw new Error('Meeting not found.');
      if (Date.parse(conv.meetingEndsAt) < Date.now()) throw new Error('This meeting has ended.');
      if (conv.recallBotId) {
        const state = await botState(cfg, conv.recallBotId).catch(() => null);
        if (state && !['call_ended', 'recording_done', 'done', 'analysis_done', 'media_expired', 'fatal'].includes(state.code)) return conv;
      }
      if (existingBotId) {
        if ((await botConversation(cfg, existingBotId)) !== conv.id) throw new Error('That AI receptionist belongs to another meeting.');
        conv.recallBotId = existingBotId;
        conv.recallGreeted = existingBotId;
        conv.meetingRecord = { status: 'pending' };
      } else {
        const startMs = conv.meetingStartsAt ? Date.parse(conv.meetingStartsAt) : Date.now();
        await this.sendReceptionist(conv, await this.training(), startMs, slotLabel(startMs, conv.lang));
      }
      conv.meetingSummary = undefined;
      this.push(conv, { from: 'system', text: 'The AI receptionist was sent to this Zoom meeting.' });
      await this.db.putConversation(conv);
      return conv;
    });
  }

  private greeting = new Set<string>();

  /** Someone joined or left a Zoom call with the AI receptionist. */
  async receptionistJoin(join: RecallJoin) {
    const cfg = this.getCfg();
    const data = await this.training();
    if (join.name === `${data.settings.assistantName} (AI)`.slice(0, 100)) return;
    const test = join.convId === 'receptionist-test';
    if (test) {
      if (join.left || this.greeting.has(join.botId)) return;
      this.greeting.add(join.botId);
      await greetClient(cfg, join.botId).catch((e: Error) =>
        this.db.log({ level: 'warning', text: `The AI receptionist could not greet the client first: ${e.message}` })
      );
      return;
    }

    const pid = join.pid || join.name.toLowerCase();
    const change = await this.withLock(join.convId, async () => {
      const conv = await this.db.getConversation(join.convId);
      if (!conv || conv.recallBotId !== join.botId) return null;
      const before = conv.meetingPeople ?? [];
      const others = before.filter((p) => p.pid !== pid);
      const client = conv.clientName || 'the client';
      let action: 'greet' | 'handover' | 'quiet' | 'resume' | 'tell' | 'none' = 'none';
      let member = '';

      if (join.left) {
        const gone = before.find((p) => p.pid === pid);
        if (!gone) return null;
        conv.meetingPeople = others;
        if (gone.team && conv.meetingHandedOver && !others.some((p) => p.team)) {
          conv.meetingHandedOver = undefined;
          action = 'resume';
          member = gone.name;
        } else if (!conv.meetingHandedOver) action = 'tell';
      } else {
        if (before.some((p) => p.pid === pid)) return null;
        const team = conv.meetingTeam ?? [];
        let t = team.find((m) => samePerson(m.zoomName || m.name, join.name) || samePerson(m.name, join.name));
        // Zoom often shows a different name from the one typed, so the next newcomer after the team link was used is taken as that member.
        if (!t && before.some((p) => !p.team) && !samePerson(client, join.name) && !before.some((p) => samePerson(p.name, join.name))) {
          t = [...team].reverse().find((m) => !m.zoomName && Date.now() - Date.parse(m.at) < 3 * 60_000);
        }
        if (t) {
          member = t.name;
          conv.meetingTeam = team.map((m) => (m === t ? { ...m, zoomName: join.name || m.name, told: true } : m));
        }
        conv.meetingPeople = [...others, { pid, name: join.name || 'Someone', team: Boolean(t) }].slice(-20);
        if (t) {
          if (conv.meetingHandedOver) action = 'none';
          else {
            conv.meetingHandedOver = true;
            action = others.some((p) => !p.team) ? 'handover' : 'quiet';
          }
        } else if (conv.meetingHandedOver) {
          action = 'none';
        } else if (conv.recallGreeted !== join.botId) {
          conv.recallGreeted = join.botId;
          action = 'greet';
        } else action = 'tell';
      }
      if (action === 'resume' && others.length) conv.recallGreeted = join.botId;
      await this.db.putConversation(conv);
      const people = (conv.meetingPeople ?? []).filter((p) => !p.team).map((p) => p.name);
      return { action, member, client, people };
    });
    if (!change) return;
    await this.db.flush();

    const { action, member, client, people } = change;
    const present = people.length
      ? `People currently in this call besides you: ${people.join(', ')}. The call was booked for ${client}. Address people by the names listed here.`
      : 'Nobody else is in this call right now.';
    try {
      if (action === 'greet') {
        if (people.length && !samePerson(client, people[0])) await tellPeople(cfg, join.botId, present).catch(() => false);
        await greetClient(cfg, join.botId);
      } else if (action === 'handover') {
        await sleep(2500);
        if (!(await handOverToTeam(cfg, join.botId, member, people[0] || client))) throw new Error('the AI voice session did not answer');
      } else if (action === 'quiet') {
        await quietVoice(cfg, join.botId, `${member}, a member of our firm's team, is in this call and will lead it. Stay quiet.`);
      } else if (action === 'resume') {
        // A dropped connection often comes straight back.
        await sleep(8000);
        await this.db.refresh().catch(() => undefined);
        const fresh = await this.db.getConversation(join.convId);
        if (fresh?.recallBotId !== join.botId || fresh.meetingHandedOver) return;
        const left = (fresh.meetingPeople ?? []).filter((p) => !p.team).map((p) => p.name);
        await resumeVoice(
          cfg,
          join.botId,
          `${member} from our team has left the call. You are looking after the client again. ${left.length ? `People still in the call: ${left.join(', ')}. Briefly tell them you are still here and continue helping them.` : ''}`,
          left.length > 0
        );
      } else if (action === 'tell') {
        await tellPeople(cfg, join.botId, present);
      }
    } catch (e) {
      await this.db.log({
        level: 'warning',
        text: `The AI receptionist could not ${action === 'greet' ? 'greet the client first' : 'update the call'}: ${(e as Error).message}`,
        convId: join.convId,
      });
    }
  }

  /** The meeting behind a team link, or null when that meeting is over or was replaced. */
  async teamMeeting(convId: string, meetingId: string): Promise<Conversation | null> {
    const conv = await this.db.getConversation(convId);
    if (!conv?.zoomJoinUrl || conv.zoomMeetingId !== meetingId || !conv.meetingEndsAt) return null;
    if (Date.parse(conv.meetingEndsAt) + 2 * 3600_000 < Date.now()) return null;
    return conv;
  }

  async teamJoin(convId: string, meetingId: string, name: string): Promise<string> {
    let already: RecallJoin | null = null;
    const joinUrl = await this.withLock(convId, async () => {
      const conv = await this.teamMeeting(convId, meetingId);
      if (!conv) throw new Error('This meeting has ended or was replaced.');
      const team = (conv.meetingTeam ?? []).filter((t) => t.name.toLowerCase() !== name.toLowerCase());
      conv.meetingTeam = [...team, { name, at: new Date().toISOString() }].slice(-10);
      // They may already be in the call and only now opened the team link.
      const inside = conv.meetingPeople?.find((p) => !p.team && samePerson(p.name, name));
      if (inside && conv.recallBotId) {
        conv.meetingPeople = conv.meetingPeople!.filter((p) => p !== inside);
        already = { botId: conv.recallBotId, convId, name: inside.name, isHost: false, pid: inside.pid };
      }
      this.push(conv, { from: 'system', text: `${name} opened the team link for this Zoom meeting.` });
      await this.db.putConversation(conv);
      return conv.zoomJoinUrl!;
    });
    if (already) await this.receptionistJoin(already);
    return joinUrl;
  }

  private recording = false;

  /** Saves the transcript and AI notes of finished Zoom meetings. */
  async collectMeetingRecords() {
    const cfg = this.getCfg();
    if (!recallReady(cfg) || this.recording) return;
    this.recording = true;
    try {
      const now = Date.now();
      const due = (await this.db.listConversations()).filter(
        (c) =>
          c.meetingRecord?.status === 'pending' &&
          c.recallBotId &&
          c.meetingStartsAt &&
          now > Date.parse(c.meetingStartsAt) - 10 * 60_000 &&
          now - Date.parse(c.meetingRecord.checkedAt ?? '1970-01-01') > RECORD_RETRY_MS
      );
      for (const c of due.slice(0, 3)) {
        const botId = c.recallBotId!;
        const expired = now - Date.parse(c.meetingEndsAt ?? c.meetingStartsAt!) > SUMMARY_GIVE_UP_MS;
        let lines: TranscriptLine[] | null = null;
        let notes = '';
        let transcript = '';
        try {
          lines = await botTranscript(cfg, botId);
          if (lines?.length) {
            transcript = transcriptText(lines);
            notes = await this.meetingNotes(c, transcript);
          }
        } catch (e) {
          if (now - this.lastRecordError > 3600_000) {
            this.lastRecordError = now;
            await this.db.log({ level: 'warning', text: `Meeting notes not available yet: ${(e as Error).message}`, convId: c.id });
          }
          lines = null;
        }
        const record = lines?.length
          ? await this.keepTranscript(c, {
              zoomMeetingId: c.zoomMeetingId ?? botId,
              start: c.meetingStartsAt!,
              end: c.meetingEndsAt ?? c.meetingStartsAt!,
              brief: c.meetingBrief,
            }, notes, transcript)
          : undefined;
        await this.withLock(c.id, async () => {
          const conv = await this.db.getConversation(c.id);
          if (!conv || conv.recallBotId !== botId || conv.meetingRecord?.status !== 'pending') return;
          const who = conv.clientName || `+${conv.clientPhone}`;
          if (record) {
            conv.meetingRecord = record;
            this.push(conv, { from: 'system', text: `Notes from the Zoom meeting with ${who}:\n\n${notes}`, note: 'AI meeting notes' });
            await this.db.log({ level: 'success', text: `Meeting notes saved for ${who}.`, convId: c.id });
            await this.tellStaff(conv, await this.training(), `Meeting notes for ${who}:\n${notes.slice(0, 1500)}`);
          } else if (lines || expired) {
            conv.meetingRecord = { status: 'none' };
          } else {
            conv.meetingRecord = { status: 'pending', checkedAt: new Date().toISOString() };
          }
          await this.db.putConversation(conv);
        });
      }
      for (const c of await this.db.listConversations()) {
        for (const p of c.meetingHistory ?? []) {
          if (p.record?.status !== 'pending' || !p.botId) continue;
          if (now - Date.parse(p.record.checkedAt ?? '1970-01-01') < RECORD_RETRY_MS) continue;
          if (now - Date.parse(p.record.requested ?? p.end) > SUMMARY_GIVE_UP_MS) continue;
          await this.meetingTranscript(c.id, p.zoomMeetingId, false).catch(() => undefined);
        }
      }
    } finally {
      this.recording = false;
    }
  }

  private botHistory: { at: number; list: Awaited<ReturnType<typeof pastBots>> } | null = null;

  private async earlierBots() {
    const cfg = this.getCfg();
    if (!recallReady(cfg)) return [];
    if (this.botHistory && Date.now() - this.botHistory.at < 5 * 60_000) return this.botHistory.list;
    try {
      this.botHistory = { at: Date.now(), list: await pastBots(cfg) };
    } catch {
      this.botHistory = { at: Date.now(), list: this.botHistory?.list ?? [] };
    }
    return this.botHistory.list;
  }

  /** Every earlier meeting of a client: saved ones, plus older ones found in the chat and in Recall.ai. */
  private historyOf(c: Conversation, bots: Awaited<ReturnType<typeof pastBots>>): PastMeeting[] {
    const found = new Map<string, PastMeeting>();
    for (const m of c.messages) {
      const link = /https:\/\/\S*zoom\.us\/j\/(\d+)\S*/.exec(m.text);
      if (!link || found.has(link[1])) continue;
      found.set(link[1], {
        zoomMeetingId: link[1],
        start: m.at,
        end: new Date(Date.parse(m.at) + 30 * 60_000).toISOString(),
        joinUrl: link[0],
      });
    }
    for (const b of bots) {
      if (b.convId !== c.id) continue;
      const had = found.get(b.meetingId);
      if (had?.botId && !b.recorded) continue;
      found.set(b.meetingId, {
        zoomMeetingId: b.meetingId,
        start: b.start,
        end: b.end,
        joinUrl: had?.joinUrl ?? `https://zoom.us/j/${b.meetingId}`,
        botId: b.recorded ? b.botId : undefined,
        brief: b.title ? { title: b.title.replace(/^[^:]*:\s*/, ''), agenda: '', notes: '' } : undefined,
      });
    }
    for (const p of c.meetingHistory ?? []) found.set(p.zoomMeetingId, p);
    if (c.zoomMeetingId) found.delete(c.zoomMeetingId);
    return [...found.values()];
  }

  /** The transcript and notes of one meeting, made now if they are not saved yet. */
  async meetingTranscript(convId: string, zoomMeetingId: string, asked = true): Promise<MeetingRecord> {
    const cfg = this.getCfg();
    const conv = await this.db.getConversation(convId);
    if (!conv) throw new Error('Meeting not found.');
    const current = conv.zoomMeetingId === zoomMeetingId;
    const past = current ? undefined : this.historyOf(conv, await this.earlierBots()).find((p) => p.zoomMeetingId === zoomMeetingId);
    if (!current && !past) throw new Error('Meeting not found.');
    const saved = current ? conv.meetingRecord : past!.record;
    if (saved?.status === 'done') {
      if (saved.stored !== 'mongo') return saved;
      const doc = mongoReady(cfg) ? await loadTranscript(cfg, zoomMeetingId) : null;
      if (!doc) throw new Error('This transcript is saved in MongoDB, which is not available right now.');
      return { ...saved, notes: doc.notes, transcript: doc.transcript };
    }
    const botId = current ? conv.recallBotId : past!.botId;
    if (!botId || !recallReady(cfg)) return { status: 'none' };
    const lines = await botTranscript(cfg, botId, true);
    let record: MeetingRecord;
    if (!lines) {
      const at = new Date().toISOString();
      record = { status: 'pending', checkedAt: at, requested: saved?.requested ?? (asked ? at : undefined) };
    }
    else if (!lines.length) record = { status: 'none' };
    else {
      const transcript = transcriptText(lines);
      const notes = await this.meetingNotes(conv, transcript).catch(() => '');
      const about = past ?? {
        zoomMeetingId,
        start: conv.meetingStartsAt ?? '',
        end: conv.meetingEndsAt ?? '',
        brief: conv.meetingBrief,
      };
      record = await this.keepTranscript(conv, about, notes, transcript);
    }
    await this.withLock(convId, async () => {
      const fresh = await this.db.getConversation(convId);
      if (!fresh) return;
      if (fresh.zoomMeetingId === zoomMeetingId) {
        if (fresh.meetingRecord?.status === 'done') return;
        fresh.meetingRecord = record;
      } else {
        const entry = { ...(fresh.meetingHistory?.find((p) => p.zoomMeetingId === zoomMeetingId) ?? past!), record };
        fresh.meetingHistory = [...(fresh.meetingHistory ?? []).filter((p) => p.zoomMeetingId !== zoomMeetingId), entry];
      }
      await this.db.putConversation(fresh);
    });
    return record;
  }

  /** Saves a transcript in MongoDB when it is connected, otherwise with the chat. */
  private async keepTranscript(
    conv: Conversation,
    m: Pick<PastMeeting, 'zoomMeetingId' | 'start' | 'end' | 'brief'>,
    notes: string,
    transcript: string
  ): Promise<MeetingRecord> {
    const cfg = this.getCfg();
    if (mongoReady(cfg)) {
      try {
        await saveTranscript(cfg, {
          _id: m.zoomMeetingId,
          convId: conv.id,
          clientName: conv.clientName,
          clientPhone: conv.clientPhone,
          start: m.start,
          end: m.end,
          title: m.brief?.title,
          agenda: m.brief?.agenda,
          notes,
          transcript,
        });
        return { status: 'done', notes, stored: 'mongo' };
      } catch (e) {
        await this.db.log({ level: 'warning', text: `Meeting transcript kept with the chat: ${(e as Error).message}`, convId: conv.id });
      }
    }
    return { status: 'done', notes, transcript: transcript.slice(0, 60_000) };
  }

  /** Moves transcripts saved with chats into MongoDB. */
  async moveTranscriptsToMongo(): Promise<number> {
    if (!mongoReady(this.getCfg())) return 0;
    let moved = 0;
    for (const c of await this.db.listConversations()) {
      const local = (r?: MeetingRecord) => r?.status === 'done' && r.stored !== 'mongo' && Boolean(r.transcript);
      const items: { id: string; record: MeetingRecord }[] = [];
      if (local(c.meetingRecord) && c.zoomMeetingId) {
        const r = await this.keepTranscript(c, { zoomMeetingId: c.zoomMeetingId, start: c.meetingStartsAt ?? '', end: c.meetingEndsAt ?? '', brief: c.meetingBrief }, c.meetingRecord!.notes ?? '', c.meetingRecord!.transcript!);
        items.push({ id: c.zoomMeetingId, record: r });
      }
      for (const p of c.meetingHistory ?? []) {
        if (local(p.record)) items.push({ id: p.zoomMeetingId, record: await this.keepTranscript(c, p, p.record!.notes ?? '', p.record!.transcript!) });
      }
      const done = items.filter((i) => i.record.stored === 'mongo');
      if (!done.length) continue;
      await this.withLock(c.id, async () => {
        const fresh = await this.db.getConversation(c.id);
        if (!fresh) return;
        for (const i of done) {
          if (fresh.zoomMeetingId === i.id) fresh.meetingRecord = i.record;
          else fresh.meetingHistory = (fresh.meetingHistory ?? []).map((p) => (p.zoomMeetingId === i.id ? { ...p, record: i.record } : p));
        }
        await this.db.putConversation(fresh);
      });
      moved += done.length;
    }
    return moved;
  }

  private lastRecordError = 0;

  private async meetingNotes(conv: Conversation, transcript: string): Promise<string> {
    const cfg = this.getCfg();
    const s = (await this.training()).settings;
    const provider = s.aiProvider === 'gemini' && providerReady(cfg, 'gemini') ? 'gemini' : providerReady(cfg, 'openai') ? 'openai' : 'gemini';
    const model = provider === 'gemini' ? s.geminiModel || 'gemini-2.5-flash' : s.aiModel || 'gpt-4o-mini';
    const res = await callProvider(cfg, provider, model, [
      {
        role: 'system',
        content: [
          `You write internal meeting notes for the staff of ${s.firmName}, a law firm in the UAE.`,
          `The client is ${conv.clientName || 'the client'}. "${s.assistantName} (AI)" is the firm's AI receptionist.`,
          'Use only what was said in the transcript. Never invent facts, amounts or dates.',
          'Write in English as plain text, without Markdown symbols such as ** or #. Use these headings on their own lines, with "- " bullets under each:',
          'Summary:',
          'What the client said:',
          'Key details: (names of parties, dates, amounts, places, documents mentioned)',
          'What the client asked:',
          'Next steps for our team:',
          'Leave out a heading when nothing was said about it. If the client barely spoke, say so briefly.',
        ].join('\n'),
      },
      { role: 'user', content: transcript.slice(0, 60_000) },
    ]);
    const notes = res.reply.trim();
    if (!notes) throw new Error('The AI returned empty notes.');
    const record = callClientNote(conv, transcript, await knownClients(cfg), `${s.assistantName} (AI)`.slice(0, 100));
    return record ? `${notes}\n\n${record}` : notes;
  }

  private botCache = new Map<string, { at: number; state: NonNullable<MeetingInfo['ai']> }>();

  /** Every booked Zoom call, with the AI receptionist's live status for current ones. */
  async meetings(): Promise<MeetingInfo[]> {
    const cfg = this.getCfg();
    const now = Date.now();
    const list: MeetingInfo[] = [];
    const bots = await this.earlierBots();
    const origin = recallReady(cfg) ? await publicOrigin(cfg) : '';
    for (const c of await this.db.listConversations()) {
      if (c.test) continue;
      for (const p of this.historyOf(c, bots)) {
        list.push({
          convId: c.id,
          clientName: c.clientName || `+${c.clientPhone}`,
          clientPhone: c.clientPhone,
          staffName: c.staffName,
          start: p.start,
          end: p.end,
          joinUrl: p.joinUrl,
          zoomMeetingId: p.zoomMeetingId,
          phase: 'ended',
          past: true,
          recorded: Boolean(p.botId),
          record: p.record,
          ...(p.brief ?? {}),
        });
      }
      if (!c.zoomMeetingId) continue;
      const end = c.meetingEndsAt ? Date.parse(c.meetingEndsAt) : NaN;
      if (!Number.isFinite(end)) continue;
      const start = c.meetingStartsAt ? Date.parse(c.meetingStartsAt) : end - 30 * 60_000;
      const joinUrl =
        c.zoomJoinUrl ??
        [...c.messages].reverse().map((m) => /https:\/\/\S*zoom\.us\/j\/\S+/.exec(m.text)?.[0]).find(Boolean) ??
        `https://zoom.us/j/${c.zoomMeetingId}`;
      let ai: MeetingInfo['ai'];
      // Only ask Recall about calls around now; older ones are "left" and later ones "scheduled".
      if (c.recallBotId && recallReady(cfg)) {
        if (now < start - 15 * 60_000) ai = { code: 'scheduled', label: 'Scheduled to join' };
        else if (now > end + 60 * 60_000) ai = { code: 'done', label: 'Left the call' };
        else {
          const hit = this.botCache.get(c.recallBotId);
          if (hit && now - hit.at < 10_000) ai = hit.state;
          else {
            try {
              ai = await botState(cfg, c.recallBotId);
              this.botCache.set(c.recallBotId, { at: now, state: ai });
            } catch {
              ai = { code: 'unknown', label: 'Status unavailable' };
            }
          }
        }
      }
      const aiLeft = ai && ['call_ended', 'recording_done', 'done', 'analysis_done', 'media_expired', 'fatal'].includes(ai.code);
      const phase: MeetingInfo['phase'] =
        (aiLeft && ai?.code !== 'fatal') || now > end + 15 * 60_000 || (aiLeft && now > start + 5 * 60_000)
          ? 'ended'
          : now < start - 5 * 60_000
          ? 'upcoming'
          : 'live';
      list.push({
        convId: c.id,
        clientName: c.clientName || `+${c.clientPhone}`,
        clientPhone: c.clientPhone,
        staffName: c.staffName,
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
        joinUrl,
        zoomMeetingId: c.zoomMeetingId,
        phase,
        ai,
        summary: c.meetingSummary,
        record: c.meetingRecord,
        recorded: Boolean(c.recallBotId),
        teamUrl: c.recallBotId && origin && phase !== 'ended' ? `${origin}${teamLink(cfg, c.id, c.zoomMeetingId)}` : undefined,
        ...(c.meetingBrief ?? {}),
      });
    }
    return list.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  }

  /** After a booked Zoom call ends, copies Zoom's AI Companion summary into the chat and sends it to staff. */
  async collectMeetingSummaries() {
    const cfg = this.getCfg();
    if (!zoomReady(cfg)) return;
    const now = Date.now();
    const due = (await this.db.listConversations()).filter(
      (c) =>
        c.meetingSummary === 'pending' &&
        c.zoomMeetingId &&
        c.meetingEndsAt &&
        now > Date.parse(c.meetingEndsAt) + SUMMARY_WAIT_MS &&
        now - Date.parse(c.summaryCheckedAt ?? '1970-01-01') > SUMMARY_RETRY_MS
    );
    for (const { id } of due) {
      await this.withLock(id, async () => {
        const conv = await this.db.getConversation(id);
        if (!conv || conv.meetingSummary !== 'pending' || !conv.zoomMeetingId || !conv.meetingEndsAt) return;
        const who = conv.clientName || `+${conv.clientPhone}`;
        const expired = Date.now() - Date.parse(conv.meetingEndsAt) > SUMMARY_GIVE_UP_MS;
        conv.summaryCheckedAt = new Date().toISOString();
        let found: { text: string; docUrl?: string } | null = null;
        try {
          found = await meetingSummary(cfg, conv.zoomMeetingId, conv.zoomMeetingUuid);
        } catch (e) {
          if (Date.now() - this.lastSummaryError > 3600_000) {
            this.lastSummaryError = Date.now();
            await this.db.log({ level: 'warning', text: `Zoom meeting summary not available: ${(e as Error).message}`, convId: id });
          }
        }
        if (found) {
          conv.meetingSummary = 'done';
          const link = found.docUrl ? `\n\nFull summary in Zoom: ${found.docUrl}` : '';
          this.push(conv, { from: 'system', text: `Zoom AI summary of the meeting with ${who}:\n\n${found.text}${link}`, note: 'Zoom AI Companion' });
          await this.db.log({ level: 'success', text: `Meeting summary saved for ${who}.`, convId: id });
          await this.tellStaff(conv, await this.training(), `Meeting summary for ${who}:\n${found.text.slice(0, 700)}${link}`);
        } else if (expired) {
          conv.meetingSummary = 'none';
          this.push(conv, {
            from: 'system',
            text: 'No Zoom AI summary was found for this meeting. It may not have taken place, or Meeting Summary is switched off in Zoom.',
          });
        }
        await this.db.putConversation(conv);
      });
    }
  }

  /* Staff actions from the dashboard inbox */

  /** Sends a photo, video or PDF from the dashboard chat. The caption is optional. */
  async staffSendFile(convId: string, bytes: Buffer, mime: string, name: string, caption: string) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error('Conversation not found.');
      if (conv.source === 'relevance') throw new Error('This chat is answered in Relevance. Send the file from WhatsApp.');
      const media = await saveChatFile(cfg.dataDir, bytes, mime, name, cfg);
      const noteText = caption.trim().slice(0, 1000);

      let delivered = true;
      let note = '';
      if (!conv.test) {
        if (!lineReady(cfg, conv.lineId)) {
          delivered = false;
          note = 'Not sent: WhatsApp is not connected on the server.';
        } else {
          try {
            await sendFile(cfg, conv.lineId, conv.clientPhone, {
              bytes,
              name: media.name,
              mime: media.mime,
              caption: noteText || undefined,
            });
          } catch (e) {
            delivered = false;
            note = `Not sent: ${(e as Error).message}`;
          }
        }
      }
      this.push(conv, {
        from: 'staff',
        text: noteText || media.name,
        media,
        delivered,
        note: note || undefined,
      });
      conv.mode = 'staff';
      conv.status = 'staff';
      conv.unread = 0;
      await this.db.putConversation(conv);
      return conv;
    });
  }

  async chatFile(id: string) {
    const cfg = this.getCfg();
    const local = await readChatFile(cfg.dataDir, id, cfg);
    if (local) return local;
    const conversations = await this.db.listConversations();
    for (const conv of conversations) {
      const media = conv.messages.find((m) => m.media?.id === id)?.media;
      if (media) return readChatFile(cfg.dataDir, id, cfg, media);
    }
    return null;
  }

  async staffReply(convId: string, text: string, learn: boolean) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error('Conversation not found.');
      const body = text.trim();
      if (!body) throw new Error('Write a reply first.');

      let delivered = true;
      let note = '';
      if (!conv.test) {
        if (!lineReady(cfg, conv.lineId)) {
          delivered = false;
          note = 'Not sent: WhatsApp is not connected on the server.';
        } else {
          try {
            await sendText(cfg, conv.lineId, conv.clientPhone, body);
          } catch (e) {
            delivered = false;
            note = `Not sent: ${(e as Error).message}`;
          }
        }
      }
      this.push(conv, { from: 'staff', text: body, delivered, note: note || undefined });
      conv.mode = 'staff';
      conv.status = 'staff';
      conv.unread = 0;

      let learned: { saved: boolean; reason?: string } = { saved: false };
      const data = await this.training();
      const lastClient = [...conv.messages].reverse().find((m) => m.from === 'client' && !m.text.startsWith('['));
      if (learn && data.settings.autoLearn && lastClient) {
        const why = reusableReason(body, conv.clientName);
        if (why) {
          learned = { saved: false, reason: `Not saved as a general answer because ${why}.` };
        } else {
          const qa: QA = {
            id: `learned-${Date.now().toString(36)}`,
            question: lastClient.text,
            answer: body,
            lang: detectStyle(body).replyLang,
            category: 'General',
            learned: true,
          };
          await this.db.setTraining({ ...data, qas: [qa, ...data.qas] });
          learned = { saved: true };
          await this.db.log({ level: 'success', text: `Learned a new answer from ${conv.staffName}: "${lastClient.text.slice(0, 80)}"`, convId });
        }
      }
      await this.db.putConversation(conv);
      this.sheets.logConversation(cfg, conv);
      return { conversation: conv, learned };
    });
  }

  async setMode(convId: string, mode: 'ai' | 'staff') {
    return this.withLock(convId, async () => {
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error('Conversation not found.');
      conv.mode = mode;
      conv.status = mode === 'ai' ? 'ai' : 'staff';
      this.push(conv, {
        from: 'system',
        text: mode === 'ai' ? 'Handed back to the AI assistant.' : `${conv.staffName}'s team took over this chat.`,
      });
      await this.db.putConversation(conv);
      this.sheets.logConversation(this.getCfg(), conv);
      return conv;
    });
  }

  async markSeen(convId: string) {
    return this.withLock(convId, async () => {
      const conv = await this.db.getConversation(convId);
      if (!conv?.unread) return;
      conv.unread = 0;
      await this.db.putConversation(conv);
    });
  }
}
