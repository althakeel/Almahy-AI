import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Copy, ExternalLink, FileJson, Loader2, Sheet, Trash2, TriangleAlert, Upload, XCircle } from 'lucide-react';
import { connectionsApi } from '../autopilot/client';
import type { CheckResult, ConnectionField } from '../autopilot/types';
import type { TrainingStore } from '../training/store';
import { normalize } from '../training/store';
import { StatusPill } from './StatusPill';

const DEFAULT_SHEET = 'https://docs.google.com/spreadsheets/d/15sz_2YkKKwmRY0JeOxFd1E2KrubBEe9VHAwNIv7vD9E/edit';
const KEYS = ['GOOGLE_SERVICE_ACCOUNT_EMAIL', 'GOOGLE_PRIVATE_KEY', 'GOOGLE_SHEET_ID', 'GOOGLE_CALENDAR_ID'];

const STEPS: React.ReactNode[] = [
  <>
    Open{' '}
    <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">
      Google Cloud Console
    </a>{' '}
    and create a project named <em>Almahy AI</em>.
  </>,
  <>
    In <strong>APIs &amp; Services → Library</strong>, enable{' '}
    <a href="https://console.cloud.google.com/apis/library/sheets.googleapis.com" target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">
      Google Sheets API
    </a>{' '}
    and{' '}
    <a href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">
      Google Calendar API
    </a>
    .
  </>,
  <>
    In <strong>IAM &amp; Admin → Service Accounts</strong>, click <strong>Create service account</strong>, name it{' '}
    <em>almahy-ai</em> and finish (no roles needed).
  </>,
  <>
    Open it → <strong>Keys → Add key → Create new key → JSON</strong>. A file downloads: upload or paste it here.
  </>,
  <>
    Open your Google Sheet → <strong>Share</strong> → add the service account email shown here as <strong>Editor</strong>. Do the
    same for each lawyer's calendar (<em>Make changes to events</em>).
  </>,
];

export function GoogleCard({
  fields,
  onFields,
  store,
}: {
  fields: ConnectionField[];
  onFields: (f: ConnectionField[]) => void;
  store: TrainingStore;
}) {
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields]);
  const savedEmail = byKey.get('GOOGLE_SERVICE_ACCOUNT_EMAIL')?.preview ?? '';
  const keySaved = !!byKey.get('GOOGLE_PRIVATE_KEY')?.set;

  const [keyText, setKeyText] = useState('');
  const [parsed, setParsed] = useState<{ email: string; key: string } | null>(null);
  const [keyError, setKeyError] = useState('');
  const [sheet, setSheet] = useState(() => byKey.get('GOOGLE_SHEET_ID')?.preview || DEFAULT_SHEET);
  const [calendar, setCalendar] = useState(() => byKey.get('GOOGLE_CALENDAR_ID')?.preview ?? '');
  const [busy, setBusy] = useState<'' | 'save' | 'import' | 'samples' | 'remove'>('');
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const email = parsed?.email || savedEmail;
  const sheetOk = results?.find((r) => r.name === 'Google Sheet')?.ok;
  const allOk = !!results && results.every((r) => r.ok);
  const state = results ? (allOk ? 'connected' : 'failed') : keySaved && savedEmail ? 'untested' : 'empty';

  const readKey = (text: string) => {
    setKeyText(text);
    setKeyError('');
    setParsed(null);
    if (!text.trim()) return;
    try {
      const j = JSON.parse(text) as { client_email?: string; private_key?: string; type?: string };
      if (!j.client_email || !j.private_key) throw new Error();
      setParsed({ email: j.client_email, key: j.private_key });
    } catch {
      setKeyError('This is not a service account JSON key. Download it from Keys → Add key → JSON.');
    }
  };

  const test = async () => setResults(await connectionsApi.testGoogle());

  const saveAndTest = async () => {
    setBusy('save');
    setError('');
    setNotice('');
    try {
      const values: Record<string, string> = {};
      if (parsed) {
        values.GOOGLE_SERVICE_ACCOUNT_EMAIL = parsed.email;
        values.GOOGLE_PRIVATE_KEY = parsed.key;
      }
      if (sheet.trim() !== (byKey.get('GOOGLE_SHEET_ID')?.preview ?? '')) values.GOOGLE_SHEET_ID = sheet.trim();
      if (calendar.trim() !== (byKey.get('GOOGLE_CALENDAR_ID')?.preview ?? '')) values.GOOGLE_CALENDAR_ID = calendar.trim();
      if (Object.keys(values).length) {
        onFields(await connectionsApi.save(values));
        setKeyText('');
        setParsed(null);
      }
      await test();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const importTraining = async () => {
    setBusy('import');
    setError('');
    setNotice('');
    try {
      const rows = await connectionsApi.googleTraining();
      const have = new Set(store.data.qas.map((q) => normalize(q.question)));
      const fresh = rows.filter((r) => !have.has(normalize(r.question)));
      if (fresh.length) store.addQAs(fresh.map((r) => ({ ...r, aliases: r.aliases.length ? r.aliases : undefined })));
      setNotice(
        rows.length === 0
          ? 'The Training tab has no rows yet. Add questions and answers under its headers, then import again.'
          : `Imported ${fresh.length} new Q&A${fresh.length === 1 ? '' : 's'}${rows.length - fresh.length ? ` (${rows.length - fresh.length} already taught)` : ''}.`
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const addSamples = async () => {
    setBusy('samples');
    setError('');
    setNotice('');
    try {
      const r = await connectionsApi.googleSamples();
      setNotice(
        r.added.length
          ? `Added 3 sample rows to ${r.added.join(', ')}.${r.skipped.length ? ` ${r.skipped.join(', ')} already had them.` : ''} Try "any update on my case?" in the Autopilot simulator.`
          : 'The sample rows are already in every tab.'
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove the Google connection? Calendar booking and sheet logging will stop.')) return;
    setBusy('remove');
    try {
      onFields(await connectionsApi.save(Object.fromEntries(KEYS.map((k) => [k, null]))));
      setResults(null);
      setSheet(DEFAULT_SHEET);
      setCalendar('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    if (keySaved && savedEmail) test().catch(() => undefined);
    // Test once when the page opens with a saved key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="soft-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#0f9d58] text-white">
            <Sheet size={20} />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">Google Sheets and Calendar</h2>
            <p className="text-xs text-slate-500">
              Logs chats and bookings to your sheet, answers case-status questions from it, and books into lawyers' calendars.
            </p>
          </div>
        </div>
        <StatusPill state={state} />
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">How to connect (about 10 minutes)</p>
          <ol className="mt-3 space-y-2.5">
            {STEPS.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-50 text-[11px] font-bold text-indigo-700">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded-lg bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200">
            <p className="font-semibold text-slate-800">Tabs the assistant uses in the sheet</p>
            <ul className="mt-1.5 space-y-1">
              <li><strong>Conversations</strong>: one live row per WhatsApp chat.</li>
              <li><strong>Bookings</strong>: one row per meeting booked.</li>
              <li><strong>Cases</strong>: your team fills it in (WhatsApp number, status, next step, next hearing). Clients who ask about their case get these details, matched by their WhatsApp number.</li>
              <li><strong>Training</strong>: questions and answers to import into Train AI.</li>
            </ul>
            <p className="mt-1.5 text-slate-500">Missing tabs are created automatically when you test the connection.</p>
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <span className="flex items-center justify-between text-xs font-semibold text-slate-600">
              Service account key (JSON)
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-indigo-700"
              >
                <Upload size={12} /> Upload file
              </button>
            </span>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) readKey(await f.text());
                e.target.value = '';
              }}
            />
            <textarea
              value={keyText}
              onChange={(e) => readKey(e.target.value)}
              rows={3}
              spellCheck={false}
              placeholder={keySaved ? `Key saved for ${savedEmail}. Paste a new key to replace it.` : 'Paste the contents of the downloaded .json file'}
              className="mt-1 w-full resize-none rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
            {parsed && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-700">
                <FileJson size={13} /> Key for {parsed.email} is ready to save.
              </p>
            )}
            {keyError && <p className="mt-1 text-xs text-rose-600">{keyError}</p>}
          </div>

          {email && (
            <div className="rounded-lg bg-indigo-50 px-3 py-2.5 text-xs text-indigo-900 ring-1 ring-indigo-100">
              <p className="font-semibold">Share the sheet and calendars with:</p>
              <div className="mt-1 flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate">{email}</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(email);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-indigo-700"
                >
                  <Copy size={12} /> {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          )}

          <label className="block">
            <span className="flex items-center justify-between text-xs font-semibold text-slate-600">
              Google Sheet link
              {sheet && (
                <a href={sheet.startsWith('http') ? sheet : `https://docs.google.com/spreadsheets/d/${sheet}/edit`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                  Open <ExternalLink size={11} />
                </a>
              )}
            </span>
            <input
              value={sheet}
              onChange={(e) => setSheet(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/…"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600">
              Default calendar ID <span className="font-normal text-slate-400">(optional)</span>
            </span>
            <input
              value={calendar}
              onChange={(e) => setCalendar(e.target.value)}
              placeholder="reception@almahy.ae"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
            <span className="mt-1 block text-[11px] text-slate-400">
              Used when a WhatsApp line has no calendar of its own (set per line in Train AI → WhatsApp lines).
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={saveAndTest}
              disabled={!!busy || (!parsed && !keySaved)}
              className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              {busy === 'save' && <Loader2 size={14} className="animate-spin" />} Save and test
            </button>
            <button
              onClick={importTraining}
              disabled={!!busy || !sheetOk}
              title={sheetOk ? 'Adds new rows from the Training tab to Train AI' : 'Connect the sheet first'}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === 'import' && <Loader2 size={14} className="animate-spin" />} Import Q&As from sheet
            </button>
            <button
              onClick={addSamples}
              disabled={!!busy || !sheetOk}
              title={sheetOk ? 'Adds 3 example rows to each tab' : 'Connect the sheet first'}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === 'samples' && <Loader2 size={14} className="animate-spin" />} Add sample data
            </button>
            {keySaved && (
              <button
                onClick={remove}
                disabled={!!busy}
                className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>

          {results && (
            <ul className="space-y-1.5 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
              {results.map((r) => (
                <li key={r.name} className="flex items-start gap-2 text-xs">
                  {r.ok ? (
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle size={14} className="mt-0.5 shrink-0 text-rose-500" />
                  )}
                  <span>
                    <span className="font-semibold text-slate-800">{r.name}:</span>{' '}
                    <span className="text-slate-600">{r.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {notice && <p className="text-sm text-emerald-700">{notice}</p>}
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

          <p className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <TriangleAlert size={14} className="mt-0.5 shrink-0" />
            The sheet will hold client names, numbers and messages. In Share settings, set General access to{' '}
            <strong>Restricted</strong> so only your staff and the service account can open it.
          </p>
        </div>
      </div>
    </section>
  );
}
