import type { ServerConfig } from './config';
import { callProvider, providerReady } from './providers';
import { uaeLocalIso } from './booking';
import type { Conversation, MeetingDraft, MeetingDraftResult } from '../src/autopilot/types';
import type { TrainingData } from '../src/training/store';

/** Line id of meetings created for a client who has no WhatsApp number. */
export const MEETING_LINE = 'meeting';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function cleanPhone(v: unknown): string {
  let d = typeof v === 'string' ? v.replace(/\D/g, '') : '';
  if (d.startsWith('00')) d = d.slice(2);
  // A local UAE mobile number.
  if (/^05\d{8}$/.test(d)) d = `971${d.slice(1)}`;
  return d.length >= 8 && d.length <= 15 ? d : '';
}

export const uaeInputMs = (v: string) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? Date.parse(`${v}:00+04:00`) : NaN);

export function cleanDraft(raw: unknown, data: TrainingData): MeetingDraft {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const start = str(r.start, 16).replace(' ', 'T');
  const minutes = Math.round(Number(r.minutes));
  const staffId = str(r.staffId, 100);
  return {
    convId: str(r.convId, 200),
    clientName: str(r.clientName, 80),
    clientPhone: cleanPhone(r.clientPhone),
    title: str(r.title, 150),
    agenda: str(r.agenda, 2000),
    notes: str(r.notes, 2000),
    start: Number.isFinite(uaeInputMs(start)) ? start : '',
    minutes: minutes >= 10 && minutes <= 240 ? minutes : Math.max(15, data.settings.slotMinutes || 30),
    staffId: data.whatsappRoutes.some((x) => x.enabled && x.id === staffId) ? staffId : '',
    lang: r.lang === 'AR' ? 'AR' : 'EN',
  };
}

export const meetingClients = (all: Conversation[]) =>
  all
    .filter((c) => !c.test && !c.clientPhone.includes('@'))
    .sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt));

const about = (c: Conversation) =>
  (c.caseDetails ||
    c.messages
      .filter((m) => m.from === 'client' && !m.text.startsWith('['))
      .slice(-4)
      .map((m) => m.text)
      .join(' / '))
    .replace(/\s+/g, ' ')
    .slice(0, 300);

/** Finds the client named in the request, for when the AI did not pick one. */
function findClient(text: string, clients: Conversation[]): Conversation | undefined {
  const digits = text.replace(/[\s+()-]/g, '');
  const byPhone = clients.find((c) => c.clientPhone.length >= 8 && digits.includes(c.clientPhone.slice(-9)));
  if (byPhone) return byPhone;
  const words = new Set(text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  const hits = clients.filter((c) =>
    c.clientName
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .some((w) => w.length >= 3 && words.has(w))
  );
  return hits.length === 1 ? hits[0] : undefined;
}

function fallback(text: string, prev: MeetingDraft, clients: Conversation[]): MeetingDraft {
  const d = { ...prev };
  const c = findClient(text, clients);
  if (c) {
    d.convId = c.id;
    d.clientName = c.clientName;
    d.clientPhone = c.clientPhone;
    d.lang = c.lang;
  } else {
    const phone = cleanPhone(/\+?\d[\d\s-]{7,16}\d/.exec(text)?.[0]);
    if (phone) d.clientPhone = phone;
    const name = /\b(?:with|for|client)\s+((?:[A-Z][\p{L}'-]+)(?:\s+[A-Z][\p{L}'-]+)?)/u.exec(text)?.[1];
    if (name && !d.clientName) d.clientName = name;
  }
  const now = Date.now();
  const t = text.toLowerCase();
  const time = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/.exec(t);
  if (time) {
    let h = Number(time[1] ?? time[4]);
    const m = Number(time[2] ?? time[5] ?? 0);
    if (time[3] === 'pm' && h < 12) h += 12;
    if (time[3] === 'am' && h === 12) h = 0;
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = new Date(now + 4 * 3600_000).getUTCDay();
    const named = days.findIndex((x) => t.includes(x));
    let ahead = /tomorrow|غدا|بكرة/.test(t) ? 1 : named >= 0 ? (named - today + 7) % 7 : 0;
    let day = uaeLocalIso(now + ahead * 86400_000).slice(0, 10);
    const hm = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    if (uaeInputMs(`${day}T${hm}`) < now) {
      ahead += named >= 0 ? 7 : 1;
      day = uaeLocalIso(now + ahead * 86400_000).slice(0, 10);
    }
    d.start = `${day}T${hm}`;
  } else if (/\b(now|right now|asap)\b/.test(t)) {
    d.start = uaeLocalIso(now + 5 * 60_000).slice(0, 16);
  }
  const len = /\b(\d{2,3})\s*(min|mins|minutes)\b/.exec(t);
  if (len) d.minutes = Number(len[1]);
  d.agenda = d.agenda ? `${d.agenda}\n${text}` : text;
  return d;
}

/** Reads what staff typed about a client and turns it into a meeting draft. Nothing is created yet. */
export async function draftMeeting(
  cfg: ServerConfig,
  data: TrainingData,
  all: Conversation[],
  text: string,
  previous?: unknown
): Promise<MeetingDraftResult> {
  const s = data.settings;
  const clients = meetingClients(all).slice(0, 150);
  const prev = cleanDraft(previous, data);
  const staff = data.whatsappRoutes.filter((r) => r.enabled);
  const provider =
    s.aiProvider === 'gemini' && providerReady(cfg, 'gemini')
      ? 'gemini'
      : providerReady(cfg, 'openai')
      ? 'openai'
      : providerReady(cfg, 'gemini')
      ? 'gemini'
      : null;

  let draft: MeetingDraft;
  let message = '';
  let usedAi = false;
  if (provider) {
    const now = Date.now();
    const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', weekday: 'long' }).format(now);
    const system = [
      `You help staff of ${s.firmName} set up a Zoom meeting between a client and the firm's team.`,
      `Read the staff member's request, even with spelling mistakes, and fill in the meeting details.`,
      `Right now in the UAE it is ${weekday} ${uaeLocalIso(now).slice(0, 16)} (YYYY-MM-DDTHH:mm).`,
      `Office hours are ${s.bookingStart} to ${s.bookingEnd} UAE time.`,
      ``,
      `EXISTING CLIENTS (id | name | phone | language | what they told us):`,
      ...clients.map((c) => `${c.id} | ${c.clientName || 'unnamed'} | ${c.clientPhone || 'no phone'} | ${c.lang} | ${about(c)}`),
      ``,
      `TEAM (id | name | role | cases):`,
      ...staff.map((r) => `${r.id} | ${r.staffName} | ${r.staffRole} | ${r.caseTypes}`),
      ``,
      previous ? `CURRENT DRAFT (keep every field the new request does not change):\n${JSON.stringify(prev)}` : '',
      ``,
      `Reply with ONLY a JSON object with these keys:`,
      `convId: the id of the matching existing client, or "" for a new client. Only match when the name or number clearly refers to that client.`,
      `clientName: the client's name.`,
      `clientPhone: WhatsApp number with country code, digits only, or "".`,
      `title: a short meeting title.`,
      `agenda: what the meeting will cover, one point per line. Use only what staff said or what the client told us.`,
      `notes: background about the client that the team should know, or "".`,
      `start: UAE time as YYYY-MM-DDTHH:mm, or "" if no day or time was mentioned. "now" means 5 minutes from now. If only a day is given, use ${s.bookingStart}.`,
      `minutes: length in minutes, ${prev.minutes} if not mentioned.`,
      `staffId: the id of the team member staff named, or the best fit for the matter, or "".`,
      `lang: "AR" or "EN", the client's language.`,
      `message: one or two short sentences to the staff member saying what you prepared and asking for anything missing (client, time or agenda). This is only a draft: say "I've prepared" and never say the meeting was created, booked or scheduled. If several clients could match, list them and ask which one.`,
      `Never invent a client, a phone number or facts about a case.`,
    ].join('\n');
    try {
      const model = provider === 'gemini' ? s.geminiModel || 'gemini-2.5-flash' : s.aiModel || 'gpt-4o-mini';
      const res = await callProvider(cfg, provider, model, [
        { role: 'system', content: system },
        { role: 'user', content: text },
      ]);
      const json = /\{[\s\S]*\}/.exec(res.reply)?.[0];
      if (!json) throw new Error('The AI did not return meeting details.');
      const parsed = JSON.parse(json) as Record<string, unknown>;
      const given = Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== null && v !== undefined));
      draft = cleanDraft({ ...prev, ...given }, data);
      message = str(parsed.message, 500);
      usedAi = true;
    } catch {
      draft = cleanDraft(fallback(text, prev, clients), data);
    }
  } else {
    draft = cleanDraft(fallback(text, prev, clients), data);
  }

  // Keep the chosen chat and the phone number consistent.
  let client = clients.find((c) => c.id === draft.convId);
  if (client && draft.clientPhone && client.clientPhone && draft.clientPhone !== client.clientPhone) client = undefined;
  if (!client && draft.clientPhone) client = clients.find((c) => c.clientPhone === draft.clientPhone);
  if (!client && !draft.clientName && !draft.clientPhone) client = findClient(text, clients);
  draft.convId = client?.id ?? '';
  if (client) {
    draft.clientName = client.clientName || draft.clientName;
    draft.clientPhone = client.clientPhone || draft.clientPhone;
    if (!previous) draft.lang = client.lang;
    if (!draft.notes) draft.notes = about(client);
    if (!draft.staffId) draft.staffId = staff.find((r) => r.staffName === client.staffName)?.id ?? '';
  }
  if (!draft.staffId && staff.length === 1) draft.staffId = staff[0].id;
  if (!draft.title && draft.clientName) draft.title = `Meeting with ${draft.clientName}`;
  if (draft.start && uaeInputMs(draft.start) < Date.now() - 60_000) {
    draft.start = '';
    message = `${message} That time has already passed, so please pick a new one.`.trim();
  }
  if (!usedAi) {
    const missing = [!draft.clientName && 'the client', !draft.start && 'the date and time'].filter(Boolean);
    message = `I filled in what I could${provider ? ' because the AI was unavailable' : ''}. ${
      missing.length ? `Please add ${missing.join(' and ')}.` : 'Check the details below.'
    }`;
  }
  return { draft, message: message || 'Here is the meeting I prepared. Check the details and create it.' };
}
