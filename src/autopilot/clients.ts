import type { ClientFile, ClientRecord } from './types';

type Cell = string | number | boolean | Date | null | undefined;
export interface SheetRows {
  sheet: string;
  data: Cell[][];
}

const text = (v: Cell): string => {
  if (v == null) return '';
  if (v instanceof Date) {
    const iso = v.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
  }
  return String(v).replace(/\s+/g, ' ').trim();
};

const heading = (v: Cell) => text(v).replace(/[*▼]/g, '').trim();

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /\+?\d[\d\s-]{7,16}\d/g;

const uniq = (list: string[]) => [...new Set(list.filter(Boolean))];

function table(s: SheetRows) {
  const [head = [], ...rows] = s.data;
  const cols = head.map(heading);
  return rows
    .map((r) => {
      const o: Record<string, string> = {};
      cols.forEach((c, i) => {
        const v = text(r[i]);
        if (c && v && !/لا يُستورد|للمراجعة/.test(c)) o[c] = v;
      });
      return o;
    })
    .filter((o) => Object.keys(o).length);
}

const CODE = 'كود العميل في النظام القديم';
const FILE = 'رقم الملف في النظام القديم';

/** Reads the office's client import workbook. */
export function readClientBook(sheets: SheetRows[]): ClientRecord[] {
  const clients = new Map<string, ClientRecord>();
  for (const s of sheets) {
    const company = /شركات/.test(s.sheet);
    if (!/العملاء/.test(s.sheet)) continue;
    for (const row of table(s)) {
      const code = row[CODE];
      const nameKey = company ? 'اسم الشركة / المؤسسة' : 'الاسم الكامل';
      const enKey = company ? 'اسم الشركة بالإنجليزية' : 'الاسم بالإنجليزية';
      const phoneKey = company ? 'هاتف الشركة' : 'الهاتف';
      const idKeys = ['الهوية / رقم الجواز', 'رقم الرخصة التجارية', 'الرقم الضريبي TRN'];
      const aliasKeys = ['المدير المسؤول / المفوض بالتوقيع', 'المسؤول القانوني', 'اسم الممثل القانوني'];
      const name = row[nameKey] || row[enKey];
      if (!code || !name) continue;
      const notes = row['ملاحظات'] ?? '';
      const details: Record<string, string> = {};
      for (const [k, v] of Object.entries(row)) {
        if (![CODE, nameKey, enKey, phoneKey, 'البريد الإلكتروني', 'ملاحظات'].includes(k)) details[k] = v;
      }
      const extraPhones = [...notes.matchAll(/هاتف[^:+\d]*[:\s]*(\+?\d[\d\s-]{7,16}\d)/g)].map((m) => m[1].trim());
      const extraIds = [...notes.matchAll(/(?:الهوية \/ الجواز|الرقم الضريبي)\s*:\s*([\w-]+)/g)].map((m) => m[1]);
      const other = [...notes.matchAll(/اسم\/جهة أخرى\s*:\s*([^|]+)/g)].map((m) => m[1].trim());
      clients.set(code, {
        code,
        kind: company ? 'company' : 'person',
        name,
        nameEn: row[enKey] || undefined,
        phones: uniq([...(row[phoneKey]?.match(PHONE) ?? []).map((p) => p.trim()), ...extraPhones]),
        emails: uniq([...(row['البريد الإلكتروني']?.match(EMAIL) ?? []), ...(notes.match(EMAIL) ?? [])].map((e) => e.toLowerCase())),
        ids: uniq([...idKeys.map((k) => row[k] ?? ''), ...extraIds]),
        aliases: uniq([...aliasKeys.map((k) => row[k] ?? ''), ...other]),
        details,
        notes: notes || undefined,
        files: [],
      });
    }
  }

  const files = new Map<string, ClientFile>();
  const fileSheets = ['القضايا', 'الأعمال القانونية'];
  for (const s of sheets) {
    if (!fileSheets.includes(s.sheet.trim())) continue;
    for (const row of table(s)) {
      const client = clients.get(row[CODE]);
      if (!client) continue;
      const subjectKey = 'موضوع القضية' in row ? 'موضوع القضية' : 'الموضوع';
      const kindKey = 'نوع القضية' in row ? 'نوع القضية' : 'نوع الخدمة';
      const details = { ...row };
      for (const k of [CODE, FILE, subjectKey, kindKey]) delete details[k];
      const f: ClientFile = { ref: row[FILE] ?? '', kind: row[kindKey] ?? s.sheet.trim(), subject: row[subjectKey] ?? '', details };
      client.files.push(f);
      if (f.ref) files.set(f.ref, f);
    }
  }
  for (const s of sheets) {
    const title = s.sheet.trim();
    if (fileSheets.includes(title) || /العملاء|التعليمات|القوائم|للمراجعة/.test(title)) continue;
    for (const row of table(s)) {
      const f = files.get(row[FILE]);
      if (!f) continue;
      const line = Object.entries(row)
        .filter(([k]) => k !== FILE)
        .map(([k, v]) => `${k}: ${v}`)
        .join('، ');
      if (line) f.details[title] = f.details[title] ? `${f.details[title]} | ${line}` : line;
    }
  }
  return [...clients.values()];
}
