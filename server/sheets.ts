import type { ServerConfig } from './config';
import { googleReady } from './config';
import { accessToken } from './google';
import type { Conversation } from '../src/autopilot/types';

/**
 * Google Sheets through the same service account as the calendar.
 * Share the spreadsheet with the service account email as Editor.
 */

const BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export const TABS = {
  conversations: {
    title: 'Conversations',
    headers: [
      'Updated (UAE)',
      'Client',
      'WhatsApp number',
      'Line',
      'Lawyer',
      'Status',
      'Handled by',
      'Language',
      'Last client message',
      'Last reply',
      'Messages',
      'Conversation ID',
    ],
  },
  bookings: {
    title: 'Bookings',
    headers: [
      'Booked at (UAE)',
      'Client',
      'WhatsApp number',
      'Lawyer',
      'Meeting time (UAE)',
      'Minutes',
      'Zoom link',
      'Line',
    ],
  },
  cases: {
    title: 'Cases',
    headers: [
      'WhatsApp number',
      'Client',
      'Case reference',
      'Case type',
      'Status',
      'Next step',
      'Next hearing',
      'Lawyer',
      'Note for client',
    ],
  },
  training: {
    title: 'Training',
    headers: ['Question', 'Answer', 'Language (EN/AR)', 'Category', 'Other ways to ask (separate with |)'],
  },
} as const;

const ID_COL = 'L';

export const sheetReady = (cfg: ServerConfig) => googleReady(cfg) && Boolean(cfg.google.sheetId);

const uaeTime = (d = new Date()) =>
  d.toLocaleString('en-GB', {
    timeZone: 'Asia/Dubai',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const digits = (s: string) => s.replace(/\D/g, '');
/** Same number written differently: +971 50…, 00971 50…, 050…. */
export const samePhone = (a: string, b: string) => {
  const x = digits(a);
  const y = digits(b);
  return x.length >= 7 && y.length >= 7 && x.slice(-9) === y.slice(-9);
};

async function gs<T = Record<string, unknown>>(cfg: ServerConfig, path: string, init: RequestInit = {}): Promise<T> {
  const token = await accessToken(cfg);
  const r = await fetch(`${BASE}/${encodeURIComponent(cfg.google.sheetId)}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(20_000),
  });
  const j = (await r.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!r.ok) {
    const msg = j.error?.message || `error ${r.status}`;
    const hint = /has not been used|is disabled/i.test(msg)
      ? ' Enable the Google Sheets API in your Google Cloud project.'
      : r.status === 403
      ? ` Share the sheet with ${cfg.google.clientEmail} as Editor.`
      : r.status === 404
      ? ' Check the sheet link.'
      : '';
    throw new Error(`Google Sheets: ${msg}.${hint}`);
  }
  return j;
}

const range = (tab: string, a1: string) => encodeURIComponent(`'${tab}'!${a1}`);

async function readRange(cfg: ServerConfig, tab: string, a1: string): Promise<string[][]> {
  const j = await gs<{ values?: string[][] }>(cfg, `/values/${range(tab, a1)}`);
  return j.values ?? [];
}

/** Creates any missing tabs and writes their header row. Existing tabs and their columns are left as they are. */
export async function setupSheet(cfg: ServerConfig): Promise<{ title: string; created: string[] }> {
  const meta = await gs<{ properties?: { title?: string }; sheets?: { properties: { title: string; sheetId: number } }[] }>(
    cfg,
    '?fields=properties.title,sheets.properties(title,sheetId)'
  );
  const have = new Set((meta.sheets ?? []).map((s) => s.properties.title));
  const missing = Object.values(TABS).filter((t) => !have.has(t.title));
  const created: string[] = [];

  if (missing.length) {
    const add = await gs<{ replies?: { addSheet?: { properties: { sheetId: number } } }[] }>(cfg, ':batchUpdate', {
      method: 'POST',
      body: JSON.stringify({
        requests: missing.map((t) => ({
          addSheet: { properties: { title: t.title, gridProperties: { frozenRowCount: 1 } } },
        })),
      }),
    });
    const ids = (add.replies ?? []).map((r) => r.addSheet?.properties.sheetId).filter((x): x is number => x !== undefined);
    await gs(cfg, ':batchUpdate', {
      method: 'POST',
      body: JSON.stringify({
        requests: ids.map((sheetId) => ({
          repeatCell: {
            range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
            cell: {
              userEnteredFormat: {
                textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                backgroundColor: { red: 0.11, green: 0.25, blue: 0.45 },
              },
            },
            fields: 'userEnteredFormat(textFormat,backgroundColor)',
          },
        })),
      }),
    });
    created.push(...missing.map((t) => t.title));
  }

  for (const t of Object.values(TABS)) {
    const head = await readRange(cfg, t.title, '1:1');
    if (!head[0]?.some((c) => c.trim())) {
      await gs(cfg, `/values/${range(t.title, 'A1')}?valueInputOption=RAW`, {
        method: 'PUT',
        body: JSON.stringify({ values: [t.headers] }),
      });
    }
  }
  return { title: meta.properties?.title ?? 'Spreadsheet', created };
}

/* Sample rows so staff can see what each tab looks like. Case SAMPLE-001 uses the simulator's number (+971 50 000 0000). */

export const SAMPLE_ROWS: Record<keyof typeof TABS, string[][]> = {
  conversations: [
    ['20/12/2026, 10:12', 'Sample: Ahmed Khan', '+971500000001', 'Litigation & Court Cases Line', 'Adv. Tariq Al-Mansoori', 'AI handling', 'AI', 'EN', 'When is my next hearing?', 'Your next hearing is on 15 January 2027 at 10:00.', '4', 'sample-1'],
    ['21/12/2026, 16:40', 'Sample: Fatima Al Ali', '+971500000002', 'Corporate, Contracts & POA Line', 'Adv. Layla Hassan', 'Needs attention', 'Staff', 'AR', 'أحتاج توكيل عام بشكل عاجل', 'شكراً لتواصلك. تم إبلاغ المحامية وستتواصل معك قريباً.', '3', 'sample-2'],
    ['22/12/2026, 09:05', 'Sample: Rahul Menon', '+971500000003', 'Main Reception & New Consultations', 'Sara Al-Suwaidi', 'Meeting booked', 'AI', 'EN', '2', 'Your consultation is booked for Wed 23 Dec, 11:00 am (UAE).', '6', 'sample-3'],
  ],
  bookings: [
    ['22/12/2026, 09:05', 'Sample: Rahul Menon', '+971500000003', 'Sara Al-Suwaidi', 'Wed 23 Dec, 11:00 am', '30', 'https://zoom.us/j/0000000001', 'Main Reception & New Consultations'],
    ['22/12/2026, 11:30', 'Sample: Ahmed Khan', '+971500000001', 'Adv. Tariq Al-Mansoori', 'Thu 24 Dec, 2:30 pm', '30', 'https://zoom.us/j/0000000002', 'Litigation & Court Cases Line'],
    ['22/12/2026, 13:15', 'Sample: Fatima Al Ali', '+971500000002', 'Adv. Layla Hassan', 'Mon 28 Dec, 10:00 am', '45', 'https://zoom.us/j/0000000003', 'Corporate, Contracts & POA Line'],
  ],
  cases: [
    ['+971 50 000 0000', 'Sample: Test client', 'SAMPLE-001', 'Rental dispute', 'Filed with the Rental Dispute Centre', 'Waiting for the first session date', '15 January 2027, 10:00', 'Adv. Tariq Al-Mansoori', 'Please keep the original tenancy contract ready.'],
    ['+971 50 000 0001', 'Sample: Ahmed Khan', 'SAMPLE-002', 'Labour claim', 'Under review by the Labour Court', 'Submitting the salary statements', '20 January 2027, 09:30', 'Adv. Tariq Al-Mansoori', ''],
    ['+971 50 000 0002', 'Sample: Fatima Al Ali', 'SAMPLE-003', 'توكيل عام', 'جاهز للتوقيع', 'الحضور إلى الكاتب العدل', '', 'Adv. Layla Hassan', 'يرجى إحضار الهوية الإماراتية الأصلية.'],
  ],
  training: [
    ['What documents do I need for a rental dispute?', 'Usually the tenancy contract (Ejari), rent receipts or cheque copies, any notices exchanged with the landlord, and your Emirates ID. Your lawyer will confirm anything else your case needs.', 'EN', 'Real estate', 'rent case papers | documents for landlord dispute'],
    ['هل يمكنني متابعة قضيتي عبر واتساب؟', 'نعم، يمكنك السؤال عن حالة قضيتك هنا في أي وقت، وسنرسل لك آخر المستجدات وموعد الجلسة القادمة.', 'AR', 'General', 'متابعة القضية | حالة القضية واتساب'],
    ['Do you handle labour cases?', 'Yes. We handle labour matters such as unpaid salary, end-of-service gratuity and unfair dismissal. Book a consultation and a lawyer will review your situation.', 'EN', 'Labour', 'labor case | salary not paid | gratuity claim'],
  ],
};

/** Appends three sample rows to each tab. Tabs that already have them are skipped. */
export async function addSampleRows(cfg: ServerConfig): Promise<{ added: string[]; skipped: string[] }> {
  await setupSheet(cfg);
  const added: string[] = [];
  const skipped: string[] = [];
  for (const [key, rows] of Object.entries(SAMPLE_ROWS) as [keyof typeof TABS, string[][]][]) {
    const tab = TABS[key].title;
    const existing = await readRange(cfg, tab, 'A2:Z2000');
    const marker = key === 'training' ? rows[0][0] : rows[0][key === 'cases' ? 2 : key === 'bookings' ? 6 : 11];
    if (existing.some((r) => r.includes(marker))) {
      skipped.push(tab);
      continue;
    }
    await gs(cfg, `/values/${range(tab, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      body: JSON.stringify({ values: rows }),
    });
    added.push(tab);
  }
  caseCache = null;
  return { added, skipped };
}

/* Writing: one live row per conversation, one row per booking */

export class SheetWriter {
  private chain: Promise<unknown> = Promise.resolve();
  private rows = new Map<string, number>();
  private loaded = false;
  private ready: Promise<unknown> | null = null;
  private timers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private onError: (msg: string) => void) {}

  private run(fn: () => Promise<void>) {
    this.chain = this.chain.then(fn).catch((e: Error) => {
      this.ready = null;
      this.onError(e.message);
    });
  }

  private ensure(cfg: ServerConfig) {
    if (!this.ready) this.ready = setupSheet(cfg);
    return this.ready;
  }

  private async loadRows(cfg: ServerConfig) {
    const ids = await readRange(cfg, TABS.conversations.title, `${ID_COL}2:${ID_COL}`);
    this.rows.clear();
    ids.forEach((r, i) => r[0] && this.rows.set(r[0], i + 2));
    this.loaded = true;
  }

  private async upsert(cfg: ServerConfig, id: string, values: string[]) {
    const tab = TABS.conversations.title;
    if (!this.loaded) await this.loadRows(cfg);
    let row = this.rows.get(id);
    if (row) {
      // Staff may have sorted or deleted rows: confirm the row still belongs to this chat.
      const cell = await readRange(cfg, tab, `${ID_COL}${row}`);
      if (cell[0]?.[0] !== id) {
        await this.loadRows(cfg);
        row = this.rows.get(id);
      }
    }
    if (row) {
      await gs(cfg, `/values/${range(tab, `A${row}:${ID_COL}${row}`)}?valueInputOption=RAW`, {
        method: 'PUT',
        body: JSON.stringify({ values: [values] }),
      });
    } else {
      const j = await gs<{ updates?: { updatedRange?: string } }>(
        cfg,
        `/values/${range(tab, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        { method: 'POST', body: JSON.stringify({ values: [values] }) }
      );
      const m = j.updates?.updatedRange?.match(/![A-Z]+(\d+)/);
      if (m) this.rows.set(id, Number(m[1]));
    }
  }

  logConversation(cfg: ServerConfig, conv: Conversation) {
    if (!sheetReady(cfg) || conv.test) return;
    const prev = this.timers.get(conv.id);
    if (prev) clearTimeout(prev);
    const lastClient = [...conv.messages].reverse().find((m) => m.from === 'client');
    const lastReply = [...conv.messages].reverse().find((m) => m.from === 'ai' || m.from === 'staff');
    const status = { ai: 'AI handling', needs_staff: 'Needs attention', staff: 'Staff', booked: 'Meeting booked' }[conv.status];
    const values = [
      uaeTime(new Date(conv.lastAt)),
      conv.clientName,
      `+${conv.clientPhone}`,
      conv.lineLabel,
      conv.staffName,
      status,
      conv.mode === 'ai' ? 'AI' : 'Staff',
      conv.lang,
      (lastClient?.text ?? '').slice(0, 500),
      (lastReply?.text ?? '').slice(0, 500),
      String(conv.messages.filter((m) => m.from !== 'system').length),
      conv.id,
    ];
    // Quick bursts of messages become one write.
    this.timers.set(
      conv.id,
      setTimeout(() => {
        this.timers.delete(conv.id);
        this.run(async () => {
          await this.ensure(cfg);
          await this.upsert(cfg, conv.id, values);
        });
      }, 4000)
    );
  }

  logBooking(cfg: ServerConfig, conv: Conversation, slotLabel: string, minutes: number, joinUrl: string) {
    if (!sheetReady(cfg) || conv.test) return;
    const values = [
      uaeTime(),
      conv.clientName,
      `+${conv.clientPhone}`,
      conv.staffName,
      slotLabel,
      String(minutes),
      joinUrl,
      conv.lineLabel,
    ];
    this.run(async () => {
      await this.ensure(cfg);
      await gs(
        cfg,
        `/values/${range(TABS.bookings.title, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        { method: 'POST', body: JSON.stringify({ values: [values] }) }
      );
    });
  }
}

/* Reading: tabs staff maintain. Columns are found by their header, so staff can reorder or rename them a little. */

function columnFinder(header: string[]) {
  const h = header.map((x) => x.toLowerCase());
  return (...words: string[]) => h.findIndex((x) => words.some((w) => x.includes(w)));
}

export interface CaseInfo {
  client: string;
  reference: string;
  type: string;
  status: string;
  nextStep: string;
  nextHearing: string;
  lawyer: string;
  note: string;
}

let caseCache: { key: string; at: number; rows: string[][] } | null = null;

export async function findCases(cfg: ServerConfig, phone: string): Promise<CaseInfo[]> {
  if (!sheetReady(cfg)) return [];
  const key = cfg.google.sheetId;
  if (!caseCache || caseCache.key !== key || Date.now() - caseCache.at > 60_000) {
    caseCache = { key, at: Date.now(), rows: await readRange(cfg, TABS.cases.title, 'A1:Z2000') };
  }
  const [header = [], ...rows] = caseCache.rows;
  const col = columnFinder(header);
  const c = {
    phone: col('whatsapp', 'phone', 'mobile', 'رقم', 'هاتف'),
    client: col('client', 'name', 'العميل', 'الاسم'),
    reference: col('reference', 'ref', 'case no', 'رقم القضية'),
    type: col('type', 'نوع'),
    status: col('status', 'الحالة'),
    nextStep: col('next step', 'الخطوة'),
    nextHearing: col('hearing', 'الجلسة'),
    lawyer: col('lawyer', 'المحامي'),
    note: col('note', 'ملاحظ'),
  };
  if (c.phone < 0) return [];
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
  return rows
    .filter((r) => samePhone(get(r, c.phone), phone))
    .map((r) => ({
      client: get(r, c.client),
      reference: get(r, c.reference),
      type: get(r, c.type),
      status: get(r, c.status),
      nextStep: get(r, c.nextStep),
      nextHearing: get(r, c.nextHearing),
      lawyer: get(r, c.lawyer),
      note: get(r, c.note),
    }))
    .filter((x) => x.status || x.nextStep || x.nextHearing || x.note);
}

export interface SheetQA {
  question: string;
  answer: string;
  lang: 'EN' | 'AR';
  category: string;
  aliases: string[];
}

export async function readTrainingRows(cfg: ServerConfig): Promise<SheetQA[]> {
  const [header = [], ...rows] = await readRange(cfg, TABS.training.title, 'A1:Z2000');
  const col = columnFinder(header);
  const q = col('question', 'سؤال');
  const a = col('answer', 'جواب', 'إجابة', 'اجابة');
  const l = col('language', 'lang', 'اللغة');
  const cat = col('category', 'التصنيف');
  const al = col('other', 'alias', 'phrasing');
  if (q < 0 || a < 0) throw new Error('The Training tab needs "Question" and "Answer" columns.');
  return rows
    .map((r) => {
      const question = (r[q] ?? '').trim();
      const answer = (r[a] ?? '').trim();
      const langCell = (l >= 0 ? r[l] ?? '' : '').trim().toUpperCase();
      const lang: 'EN' | 'AR' = langCell.startsWith('AR') || (!langCell && /[\u0600-\u06FF]/.test(answer)) ? 'AR' : 'EN';
      return {
        question,
        answer,
        lang,
        category: (cat >= 0 ? r[cat] ?? '' : '').trim() || 'General',
        aliases: (al >= 0 ? r[al] ?? '' : '')
          .split(/\||\n/)
          .map((x) => x.trim())
          .filter(Boolean),
      };
    })
    .filter((x) => x.question && x.answer);
}
