import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { ServerConfig } from './config';
import { downloadStateFile, imageKitReady, uploadStateFile } from './imagekit';
import { mongoReady, readSealed, writeSealed } from './mongo';
import type { ClientBook, ClientCheck, ClientFile, ClientRecord, Conversation } from '../src/autopilot/types';
import type { Lang } from '../src/training/store';

/**
 * The firm's confidential client records. They are stored encrypted, apart from the AI's training,
 * and the AI only ever sees the one record of a person who has been verified.
 */

const FILE_NAME = 'clients.enc.json';
const EMPTY: ClientBook = { updatedAt: '', source: '', clients: [] };
const CACHE_MS = 5 * 60_000;
const cache = new Map<string, { at: number; book: ClientBook }>();

const keyOf = (cfg: ServerConfig) =>
  createHash('sha256').update(`almahy-clients:${imageKitReady(cfg) ? cfg.imagekit.privateKey : cfg.password}`).digest();

function seal(cfg: ServerConfig, book: ClientBook): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyOf(cfg), iv);
  const body = Buffer.concat([cipher.update(gzipSync(JSON.stringify(book))), cipher.final()]);
  return JSON.stringify({ iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), body: body.toString('base64') });
}

function open(cfg: ServerConfig, sealed: string): ClientBook {
  const { iv, tag, body } = JSON.parse(sealed) as { iv: string; tag: string; body: string };
  const decipher = createDecipheriv('aes-256-gcm', keyOf(cfg), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return JSON.parse(gunzipSync(Buffer.concat([decipher.update(Buffer.from(body, 'base64')), decipher.final()])).toString('utf8')) as ClientBook;
}

export async function clientBook(cfg: ServerConfig, fresh = false): Promise<ClientBook> {
  const hit = cache.get(cfg.dataDir);
  if (hit && !fresh && Date.now() - hit.at < CACHE_MS) return hit.book;
  const older = () =>
    imageKitReady(cfg) ? downloadStateFile(cfg, FILE_NAME) : readFile(join(cfg.dataDir, FILE_NAME), 'utf8').catch(() => null);
  let raw: string | null;
  if (mongoReady(cfg)) {
    raw = await readSealed(cfg, 'client_records');
    if (!raw) {
      raw = await older();
      if (raw) await writeSealed(cfg, 'client_records', raw, true);
    }
  } else raw = await older();
  let book = EMPTY;
  if (raw) {
    try {
      book = open(cfg, raw);
    } catch {
      throw new Error('The client records could not be opened. Import the spreadsheet again.');
    }
  }
  cache.set(cfg.dataDir, { at: Date.now(), book });
  return book;
}

/** Records for use while answering. A storage problem never stops a reply. */
export async function knownClients(cfg: ServerConfig): Promise<ClientRecord[]> {
  return (await clientBook(cfg).catch(() => EMPTY)).clients;
}

export async function saveClientBook(cfg: ServerConfig, clients: ClientRecord[], source: string): Promise<ClientBook> {
  const book: ClientBook = { updatedAt: new Date().toISOString(), source, clients };
  const sealed = seal(cfg, book);
  if (mongoReady(cfg)) {
    await writeSealed(cfg, 'client_records', sealed);
  } else if (imageKitReady(cfg)) {
    await uploadStateFile(cfg, FILE_NAME, sealed);
  } else {
    await mkdir(cfg.dataDir, { recursive: true });
    const target = join(cfg.dataDir, FILE_NAME);
    await writeFile(`${target}.tmp`, sealed, { encoding: 'utf8', mode: 0o600 });
    await rename(`${target}.tmp`, target);
  }
  cache.set(cfg.dataDir, { at: Date.now(), book });
  return book;
}

const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x, 120)).filter(Boolean).slice(0, 10) : []);
const map = (v: unknown): Record<string, string> =>
  v && typeof v === 'object'
    ? Object.fromEntries(
        Object.entries(v as Record<string, unknown>)
          .slice(0, 40)
          .map(([k, x]) => [str(k, 80), str(x, 1500)])
          .filter(([k, x]) => k && x)
      )
    : {};

export function cleanClients(v: unknown): ClientRecord[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 20_000).flatMap((c: Partial<ClientRecord>) => {
    const code = str(c?.code, 40);
    const name = str(c?.name, 200);
    if (!code || !name) return [];
    return [
      {
        code,
        kind: c.kind === 'company' ? 'company' : 'person',
        name,
        nameEn: str(c.nameEn, 200) || undefined,
        phones: list(c.phones),
        emails: list(c.emails).map((e) => e.toLowerCase()),
        ids: list(c.ids),
        aliases: list(c.aliases),
        details: map(c.details),
        notes: str(c.notes, 1500) || undefined,
        files: (Array.isArray(c.files) ? c.files : []).slice(0, 100).map((f: Partial<ClientFile>) => ({
          ref: str(f?.ref, 60),
          kind: str(f?.kind, 100),
          subject: str(f?.subject, 500),
          details: map(f?.details),
        })),
      } satisfies ClientRecord,
    ];
  });
}

/* Matching */

const latinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
const digits = (s: string) => latinDigits(s).replace(/\D/g, '');
const idKey = (s: string) => latinDigits(s).toUpperCase().replace(/[^A-Z0-9]/g, '');

export function samePhone(a: string, b: string): boolean {
  const x = digits(a);
  const y = digits(b);
  if (x.length < 8 || y.length < 8) return false;
  const n = Math.min(9, x.length, y.length);
  return x.slice(-n) === y.slice(-n);
}

export const clientsByPhone = (clients: ClientRecord[], phone: string) =>
  phone ? clients.filter((c) => c.phones.some((p) => samePhone(p, phone))) : [];

const FILLER = new Set(
  'my name is i am im the and of mr mrs ms miss dr company co llc l l c ltd fze fzco fz est establishment trading general for this yes hi hello its it registered under with as اسمي انا أنا هو هي شركة مؤسسه للتجاره العامه ذ م ش الساده السيد الاستاذ نعم'.split(' ')
);

function nameTokens(s: string): string[] {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^a-z\u0621-\u064a0-9]+/g, ' ')
    .split(' ')
    .map((t) => (t.length > 4 ? t.replace(/^(al|el)(?=[a-z]{3})|^ال(?=.{3})/, '') : t))
    .filter((t) => t.length > 1 && !FILLER.has(t) && t !== 'al' && t !== 'el');
}

function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

function sameToken(a: string, b: string): boolean {
  if (a === b) return true;
  const n = Math.min(a.length, b.length);
  if (n < 4 || Math.abs(a.length - b.length) > 2) return false;
  return distance(a, b) <= (n >= 7 ? 2 : 1);
}

/** How well a given name fits a stored one, from 0 to 1. */
function fit(given: string[], stored: string[]): number {
  if (!given.length || !stored.length) return 0;
  const left = [...given];
  let hits = 0;
  for (const t of stored) {
    const i = left.findIndex((g) => sameToken(g, t));
    if (i >= 0) {
      hits++;
      left.splice(i, 1);
    }
  }
  const need = Math.min(2, stored.length);
  if (hits < need) return 0;
  return hits / Math.max(stored.length, Math.min(given.length, stored.length + 1));
}

export function nameScore(given: string, c: ClientRecord): number {
  const g = nameTokens(given);
  return Math.max(0, ...[c.name, c.nameEn ?? '', ...c.aliases].filter(Boolean).map((n) => fit(g, nameTokens(n))));
}

function bestByName(given: string, pool: ClientRecord[], min: number): ClientRecord | undefined {
  const scored = pool
    .map((c) => ({ c, s: nameScore(given, c) }))
    .filter((x) => x.s >= min)
    .sort((a, b) => b.s - a.s);
  if (!scored.length) return undefined;
  const tied = scored.filter((x) => x.s >= scored[0].s - 0.05).map((x) => x.c);
  if (tied.length === 1) return tied[0];
  // A person and their own company often share a name and a phone number.
  const person = tied.filter((c) => c.kind === 'person');
  if (person.length === 1 && tied.every((c) => c.phones.some((p) => person[0].phones.some((q) => samePhone(p, q))))) return person[0];
  return undefined;
}

/** The second detail the client gave matches this record. */
function proves(given: string, c: ClientRecord): boolean {
  const t = latinDigits(given);
  const emails = (t.toLowerCase().match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? []) as string[];
  if (emails.some((e) => c.emails.includes(e))) return true;
  const numbers = t.match(/\+?\d[\d\s-]{6,20}\d/g) ?? [];
  if (numbers.some((n) => c.phones.some((p) => samePhone(p, n)))) return true;
  const ids = c.ids.map(idKey).filter((i) => i.length >= 5);
  if (!ids.length) return false;
  const words = t.split(/[\s,،:]+/).map(idKey);
  const whole = idKey(t);
  return ids.some((i) => words.includes(i) || numbers.some((n) => idKey(n) === i) || (i.length >= 8 && whole.includes(i)));
}

/* What a verified client may be told */

const STAFF_ONLY = /محام|ملاحظات|lawyer|note/i;

const maskPhone = (p: string) => `•••${digits(p).slice(-3)}`;
const maskEmail = (e: string) => {
  const [u, d] = e.split('@');
  return `${u.slice(0, 1)}•••@${d ?? ''}`;
};

export const clientName = (c: ClientRecord, lang: Lang) => (lang === 'EN' && c.nameEn ? c.nameEn : c.name);

export function verifiedFacts(c: ClientRecord, lang: Lang): string {
  const ar = lang === 'AR';
  const lines = [
    ar ? `الاسم المسجل: ${clientName(c, lang)}` : `Registered name: ${clientName(c, lang)}`,
    ar ? `رقم العميل: ${c.code}` : `Client number: ${c.code}`,
  ];
  if (c.phones[0]) lines.push(ar ? `الهاتف المسجل: ${maskPhone(c.phones[0])}` : `Registered phone: ${maskPhone(c.phones[0])}`);
  if (c.emails[0]) lines.push(ar ? `البريد الإلكتروني المسجل: ${maskEmail(c.emails[0])}` : `Registered email: ${maskEmail(c.emails[0])}`);
  for (const f of c.files.slice(0, 5)) {
    const extra = Object.entries(f.details)
      .filter(([k, v]) => !STAFF_ONLY.test(k) && !/ملاحظات/.test(v))
      .map(([k, v]) => `${k}: ${v}`)
      .join('; ');
    lines.push(`${ar ? 'ملف' : 'File'} ${f.ref}: ${[f.kind, f.subject].filter(Boolean).join(' - ')}${extra ? ` (${extra})` : ''}`);
  }
  return lines.join('\n');
}

/* WhatsApp verification */

export function asksAboutRecord(text: string): boolean {
  const t = text.toLowerCase();
  return (
    /\b(existing|current|old|registered|previous|returning)\s+(client|customer)\b/.test(t) ||
    /\b(i\s*am|i'm|im|am\s+i|we\s+are|are\s+we)\s+(already\s+)?(a|an|your|one of your)?\s*(client|clients|customer|registered)\b/.test(t) ||
    /\b(my|our)\s+(client|file|case|account|record|reference)\s*(number|no|code|id|ref|details|status|record|info|information)\b/.test(t) ||
    /\b(update|status|progress|news|details|information|info|follow[ -]?up)\b.{0,25}\b(my|our)\s+(case|file|matter|record|account)\b/.test(t) ||
    /\b(my|our)\s+(file|record|records|profile|account details|registered details)\b/.test(t) ||
    /\b(do you have|check|verify|confirm|show|send)\b.{0,20}\b(my|our)\s+(details|information|data|record|file|case)\b/.test(t) ||
    /\b(client|file)\s+(code|number|id)\b/.test(t) ||
    /(عميل|موكل|زبون)\s*(قديم|سابق|حالي|مسجل|عندكم|لديكم|معكم|عندك|لديك)/.test(t) ||
    /(هل\s+)?(أنا|انا|نحن)\s+(عميل|موكل|مسجل|مسجلة|عميلة)/.test(t) ||
    /(ملفي|ملفنا|بياناتي|بياناتنا|معلوماتي|سجلي|حسابي)/.test(t) ||
    /(رقم|كود)\s+(العميل|الملف|الموكل)/.test(t) ||
    /(تحديث|حالة|مستجدات|وضع|تفاصيل|آخر|اخر|متابعة).{0,20}(قضيتي|قضيتنا|دعواي)/.test(t) ||
    /(قضيتي|قضيتنا).{0,20}(وين|وصلت|ماذا|شو صار|ايش صار)/.test(t) ||
    /(وين|أين|اين|شو|ايش|ماذا|كيف).{0,15}(قضيتي|قضيتنا)/.test(t)
  );
}

const declines = (text: string) =>
  /\b(new client|i'?m new|i am new|not a client|first time|never ?mind|cancel|forget it|skip)\b|عميل جديد|أول مرة|اول مرة|لست عميل|مش عميل|مو عميل|إلغاء|الغاء|خلاص/i.test(text);

const MAX_TRIES = 3;
const STEP_MS = 30 * 60_000;
const LOCK_MS = 24 * 3600_000;

export interface CheckStep {
  check: ClientCheck;
  reply: string;
  /** For staff. */
  alert?: string;
}

const say = (lang: Lang, en: string, ar: string) => (lang === 'AR' ? ar : en);

export function verifiedClient(conv: Conversation, clients: ClientRecord[]): ClientRecord | undefined {
  const c = conv.clientCheck;
  return c?.status === 'verified' && c.code ? clients.find((x) => x.code === c.code) : undefined;
}

export function startCheck(conv: Conversation, question: string, lang: Lang): CheckStep | null {
  const prev = conv.clientCheck;
  const recent = prev && Date.now() - Date.parse(prev.at) < LOCK_MS;
  const tries = recent ? prev.tries : 0;
  if (tries >= MAX_TRIES) return null;
  return {
    check: { status: 'name', at: new Date().toISOString(), lang, question: question.slice(0, 300), tries },
    reply: say(
      lang,
      'To keep your information private, I first need to confirm who you are. Please send your full name, or your company name, as registered with us.',
      'حفاظاً على سرية معلوماتك، أحتاج أولاً إلى التأكد من هويتك. يرجى إرسال اسمك الكامل أو اسم شركتك كما هو مسجل لدينا.'
    ),
  };
}

function success(c: ClientRecord, prev: ClientCheck): CheckStep {
  const lang = prev.lang;
  const facts = verifiedFacts(c, lang);
  const tail = c.files.length
    ? say(lang, 'How can I help you with this?', 'كيف أستطيع مساعدتك في ذلك؟')
    : say(lang, 'Our team will follow up with you about your file. What would you like to know?', 'سيتابع معك فريقنا بخصوص ملفك. ما الذي تود معرفته؟');
  return {
    check: { status: 'verified', at: new Date().toISOString(), lang, tries: 0, code: c.code, label: c.nameEn || c.name },
    reply: say(lang, `Thank you, you're verified as one of our clients.\n\n${facts}\n\n${tail}`, `شكراً لك، تم التحقق من أنك أحد عملائنا.\n\n${facts}\n\n${tail}`),
    alert: `Verified existing client ${c.nameEn || c.name} (client ${c.code}). They asked: "${prev.question ?? ''}"`,
  };
}

function failure(prev: ClientCheck): CheckStep {
  const tries = prev.tries + 1;
  const lang = prev.lang;
  const at = new Date().toISOString();
  if (tries < MAX_TRIES) {
    return {
      check: { ...prev, status: 'name', given: undefined, tries, at },
      reply: say(
        lang,
        "I couldn't confirm those details. Please send your full name, or your company name, exactly as registered with us.",
        'لم أتمكن من تأكيد هذه البيانات. يرجى إرسال اسمك الكامل أو اسم شركتك تماماً كما هو مسجل لدينا.'
      ),
    };
  }
  return {
    check: { status: 'failed', at, lang, tries },
    reply: say(
      lang,
      "I couldn't verify your details automatically. Our team will check and get back to you.",
      'لم أتمكن من التحقق من بياناتك تلقائياً. سيتحقق فريقنا منها ويتواصل معك.'
    ),
    alert: `Could not verify this person as an existing client. They asked: "${prev.question ?? ''}"`,
  };
}

/** Handles the client's answer during verification. Returns null when the message should be answered normally. */
export function continueCheck(conv: Conversation, text: string, clients: ClientRecord[]): CheckStep | null | 'stop' {
  const prev = conv.clientCheck;
  if (!prev || (prev.status !== 'name' && prev.status !== 'proof')) return null;
  if (Date.now() - Date.parse(prev.at) > STEP_MS || declines(text) || text.trim().split(/\s+/).length > 20) return 'stop';
  const answer = text.trim().slice(0, 200);
  const byPhone = clientsByPhone(clients, conv.clientPhone);

  if (prev.status === 'name') {
    if (!nameTokens(answer).length) return failure(prev);
    if (byPhone.length) {
      const hit = bestByName(answer, byPhone, 0.5);
      if (hit) return success(hit, prev);
    }
    // The same question is asked whether or not the name was found, so nothing is given away.
    return {
      check: { ...prev, status: 'proof', given: answer, at: new Date().toISOString() },
      reply: say(
        prev.lang,
        'Thank you. Please also send one detail registered with us: your email address, your registered phone number, or your Emirates ID, passport or trade licence number.',
        'شكراً لك. يرجى أيضاً إرسال معلومة واحدة مسجلة لدينا: بريدك الإلكتروني، أو رقم هاتفك المسجل، أو رقم الهوية أو جواز السفر أو الرخصة التجارية.'
      ),
    };
  }

  const given = prev.given ?? '';
  const pool = clients.filter((c) => proves(answer, c));
  const hit = bestByName(given, pool, 0.6);
  return hit ? success(hit, prev) : failure(prev);
}

/* Zoom */

/** What the AI receptionist may know about this meeting's client. */
export function callClientBrief(conv: Conversation, clients: ClientRecord[]): string {
  if (!clients.length) return '';
  const verified = verifiedClient(conv, clients);
  const candidates = verified ? [verified] : clientsByPhone(clients, conv.clientPhone).slice(0, 3);
  const head = [
    'EXISTING CLIENT CHECK (confidential)',
    '- Never mention that the firm keeps a client list, and never discuss any other client.',
    '- Right after your greeting, ask once whether they are already a client of the firm. If they say no, carry on with the call normally.',
    '- If they say yes, or if they ask about their own file, case or records at any point, ask them to tell you their full name or company name as registered with us. Do not suggest a name to them.',
  ];
  if (!candidates.length) {
    return [
      ...head,
      '- You have no record to confirm on this call. Whatever name they give, thank them and say our team will confirm their file and follow up. Do not say whether or not they are registered.',
    ].join('\n');
  }
  const records = candidates
    .map((c) => `Candidate names: ${[c.name, c.nameEn, ...c.aliases].filter(Boolean).join(' / ')}\n${verifiedFacts(c, conv.lang)}`)
    .join('\n\n');
  return [
    ...head,
    '- Only if the full name they say clearly matches one of the candidate names below, confirm that they are verified as a client and you may use that record to help them. Allow for small differences in pronunciation or spelling.',
    '- If it does not match, do not reveal anything below. Say our team will confirm their file and follow up.',
    '- Never read out these records before the name matches.',
    records,
  ].join('\n');
}

/** After a call, notes for staff which client record the speaker's name points to. */
export function callClientNote(conv: Conversation, transcript: string, clients: ClientRecord[], botName: string): string {
  if (!clients.length) return '';
  const verified = verifiedClient(conv, clients);
  if (verified) return `Client record:\n- Verified existing client ${verified.nameEn || verified.name} (client ${verified.code}).`;
  const team = new Set((conv.meetingTeam ?? []).flatMap((t) => [t.name.toLowerCase(), (t.zoomName ?? '').toLowerCase()]));
  const said = transcript
    .split('\n')
    .map((l) => l.match(/^\[[^\]]+\]\s*([^:]+):\s*(.*)$/))
    .filter((m): m is RegExpMatchArray => !!m && m[1] !== botName && !team.has(m[1].toLowerCase()))
    .slice(0, 12)
    .map((m) => m[2])
    .join(' ');
  if (!said) return '';
  const words = nameTokens(said);
  const spoken = (c: ClientRecord) =>
    [c.name, c.nameEn ?? '', ...c.aliases].some((n) => {
      const t = nameTokens(n);
      return t.length >= 2 && t.every((x) => words.some((w) => sameToken(w, x)));
    });
  const byPhone = clientsByPhone(clients, conv.clientPhone);
  const confirmed = byPhone.find(spoken);
  if (confirmed) return `Client record:\n- The booking number and the name given in the call match existing client ${confirmed.nameEn || confirmed.name} (client ${confirmed.code}).`;
  const possible = clients.filter(spoken).slice(0, 3);
  if (possible.length) {
    return `Client record:\n- Possible existing client, not verified: ${possible.map((c) => `${c.nameEn || c.name} (client ${c.code})`).join(', ')}. Please confirm before sharing any details.`;
  }
  return '';
}
