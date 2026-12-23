import { CATEGORIES } from './store';
import type { Lang } from './store';

/**
 * Reads PDF, Word (.docx), Excel (.xlsx), CSV and text files in the browser.
 * Nothing is uploaded anywhere: the file is read on this computer and only the
 * extracted text is saved in the browser's own storage.
 */

export const ACCEPT = '.pdf,.docx,.xlsx,.csv,.txt,.md';
export const MAX_BYTES = 15 * 1024 * 1024;
export const MAX_CHARS = 400_000;

export interface ImportedQA {
  question: string;
  answer: string;
  lang: Lang;
  category: string;
}

export type FileImport =
  | {
      kind: 'document';
      title: string;
      text: string;
      lang: Lang;
      source: string;
      truncated: boolean;
    }
  | {
      kind: 'qa';
      title: string;
      rows: ImportedQA[];
      fallbackText: string;
      lang: Lang;
      source: string;
    };

const extOf = (name: string) => (name.split('.').pop() ?? '').toLowerCase();
const baseName = (name: string) => name.replace(/\.[^.]+$/, '');

export function detectLang(text: string): Lang {
  const arabic = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return arabic > latin ? 'AR' : 'EN';
}

function tidy(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/* ------------------------------ PDF ------------------------------ */

async function readPdf(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;

  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  let pdf;
  try {
    pdf = await task.promise;
  } catch (e) {
    const name = (e as { name?: string })?.name ?? '';
    if (name === 'PasswordException') {
      throw new Error('This PDF is password-protected. Remove the password and try again.');
    }
    throw new Error('This PDF could not be opened. It may be damaged.');
  }

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let out = '';
    for (const item of content.items) {
      if ('str' in item) {
        out += item.str;
        out += item.hasEOL ? '\n' : ' ';
      }
    }
    pages.push(out.replace(/[ \t]{2,}/g, ' ').trim());
  }
  await task.destroy();

  const text = tidy(pages.filter(Boolean).join('\n\n'));
  if (text.length < 20) {
    throw new Error(
      'No readable text was found in this PDF. It is probably a scan (a picture of a page). Use a text-based PDF, or paste the text.'
    );
  }
  return text;
}

/* ------------------------------ Word ----------------------------- */

async function readDocx(file: File): Promise<string> {
  const mammoth = (await import('mammoth')).default;
  try {
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    const text = tidy(value);
    if (!text) throw new Error('empty');
    return text;
  } catch {
    throw new Error('This Word file could not be read, or it has no text in it. Save it as .docx and try again.');
  }
}

/* ----------------------- Tables (Excel / CSV) --------------------- */

const Q_HEADERS = ['question', 'questions', 'q', 'client question', 'سؤال', 'السؤال', 'الاسئله', 'الأسئلة'];
const A_HEADERS = ['answer', 'answers', 'a', 'reply', 'response', 'approved answer', 'جواب', 'الجواب', 'اجابه', 'إجابة', 'الإجابة', 'الاجابة'];
const L_HEADERS = ['language', 'lang', 'اللغة', 'لغة'];
const C_HEADERS = ['category', 'topic', 'التصنيف', 'الموضوع'];

const clean = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
};

const idx = (header: string[], names: string[]) =>
  header.findIndex((h) => names.includes(h.toLowerCase().replace(/^\uFEFF/, '')));

function tableToQa(rows: string[][]): ImportedQA[] | null {
  if (rows.length < 2) return null;
  const header = rows[0];
  const qi = idx(header, Q_HEADERS);
  const ai = idx(header, A_HEADERS);
  if (qi < 0 || ai < 0) return null;
  const li = idx(header, L_HEADERS);
  const ci = idx(header, C_HEADERS);

  const out: ImportedQA[] = [];
  for (const r of rows.slice(1)) {
    const question = r[qi] ?? '';
    const answer = r[ai] ?? '';
    if (!question || !answer) continue;
    const langCell = (li >= 0 ? r[li] : '').toUpperCase();
    const lang: Lang =
      langCell.startsWith('AR') ? 'AR' : langCell.startsWith('EN') ? 'EN' : detectLang(question + answer);
    const catCell = ci >= 0 ? r[ci] : '';
    const category = CATEGORIES.find((c) => c.toLowerCase() === catCell.toLowerCase()) ?? 'General';
    out.push({ question, answer, lang, category });
  }
  return out.length ? out : null;
}

function tableToText(rows: string[][], label?: string): string {
  const nonEmpty = rows.filter((r) => r.some(Boolean));
  if (nonEmpty.length === 0) return '';
  const header = nonEmpty[0];
  const useHeader = nonEmpty.length > 1 && header.filter(Boolean).length >= 2;
  const lines = (useHeader ? nonEmpty.slice(1) : nonEmpty).map((r) =>
    useHeader
      ? r
          .map((cell, i) => (cell ? `${header[i] || `Column ${i + 1}`}: ${cell}` : ''))
          .filter(Boolean)
          .join(' | ')
      : r.filter(Boolean).join(' | ')
  );
  return (label ? `${label}\n` : '') + lines.filter(Boolean).join('\n');
}

async function readXlsx(file: File): Promise<{ sheets: { name: string; rows: string[][] }[] }> {
  const { default: readXlsxFile } = await import('read-excel-file/browser');
  let sheets;
  try {
    sheets = await readXlsxFile(file);
  } catch {
    throw new Error('This Excel file could not be read. Save it as .xlsx (not .xls) and try again.');
  }
  return {
    sheets: sheets.map((s) => ({
      name: s.sheet,
      rows: s.data.map((r) => r.map(clean)),
    })),
  };
}

function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const delim = [',', ';', '\t']
    .map((d) => ({ d, n: firstLine.split(d).length }))
    .sort((a, b) => b.n - a.n)[0].d;

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some(Boolean));
}

/* ------------------------------ Entry ----------------------------- */

const SOURCE_LABEL: Record<string, string> = {
  pdf: 'PDF',
  docx: 'Word',
  xlsx: 'Excel',
  csv: 'CSV',
  txt: 'Text',
  md: 'Text',
};

export async function importFile(file: File): Promise<FileImport> {
  const ext = extOf(file.name);

  if (ext === 'doc') {
    throw new Error('Old Word files (.doc) are not supported. Open it in Word and save it as .docx.');
  }
  if (ext === 'xls') {
    throw new Error('Old Excel files (.xls) are not supported. Open it in Excel and save it as .xlsx.');
  }
  if (!SOURCE_LABEL[ext]) {
    throw new Error('This file type is not supported. Use PDF, Word (.docx), Excel (.xlsx), CSV or text.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error(`This file is larger than ${Math.round(MAX_BYTES / 1024 / 1024)} MB. Split it into smaller files.`);
  }
  if (file.size === 0) {
    throw new Error('This file is empty.');
  }

  const title = baseName(file.name);
  const source = SOURCE_LABEL[ext];

  let text = '';

  if (ext === 'pdf') {
    text = await readPdf(file);
  } else if (ext === 'docx') {
    text = await readDocx(file);
  } else if (ext === 'xlsx') {
    const { sheets } = await readXlsx(file);
    for (const s of sheets) {
      const qa = tableToQa(s.rows);
      if (qa) {
        const fallback = sheets.map((x) => tableToText(x.rows, sheets.length > 1 ? `Sheet: ${x.name}` : undefined)).filter(Boolean).join('\n\n');
        return { kind: 'qa', title, rows: qa, fallbackText: fallback, lang: detectLang(fallback), source };
      }
    }
    text = sheets
      .map((s) => tableToText(s.rows, sheets.length > 1 ? `Sheet: ${s.name}` : undefined))
      .filter(Boolean)
      .join('\n\n');
    if (!text.trim()) throw new Error('This Excel file has no data in it.');
  } else if (ext === 'csv') {
    const rows = parseCsv(await file.text());
    const qa = tableToQa(rows);
    const fallback = tableToText(rows);
    if (qa) return { kind: 'qa', title, rows: qa, fallbackText: fallback, lang: detectLang(fallback), source };
    text = fallback;
    if (!text.trim()) throw new Error('This CSV file has no data in it.');
  } else {
    text = tidy(await file.text());
    if (!text) throw new Error('This file is empty.');
  }

  const truncated = text.length > MAX_CHARS;
  if (truncated) text = text.slice(0, MAX_CHARS);
  return { kind: 'document', title, text, lang: detectLang(text), source, truncated };
}
