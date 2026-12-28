import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Lock, Search, Upload, X } from 'lucide-react';
import { autopilotApi } from '../autopilot/client';
import { readClientBook } from '../autopilot/clients';
import type { ClientBook, ClientRecord } from '../autopilot/types';

const PAGE = 100;

export function ClientsSection() {
  const [book, setBook] = useState<ClientBook | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | ClientRecord['kind']>('all');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<ClientRecord | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    autopilotApi.clients().then(setBook, (e: Error) => setError(e.message));
  }, []);

  const upload = async (file: File) => {
    setBusy(true);
    setError('');
    try {
      const { default: readXlsxFile } = await import('read-excel-file/browser');
      const sheets = await readXlsxFile(file).catch(() => {
        throw new Error('This Excel file could not be read. Save it as .xlsx and try again.');
      });
      const clients = readClientBook(sheets as Parameters<typeof readClientBook>[0]);
      if (!clients.length) throw new Error('No clients were found. Use the office import template with the client sheets.');
      if (book?.clients.length && !window.confirm(`Replace the ${book.clients.length} saved clients with ${clients.length} from this file?`)) return;
      setBook(await autopilotApi.importClients(clients, file.name));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (picker.current) picker.current.value = '';
    }
  };

  const clients = book?.clients ?? [];
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qd = q.replace(/\D/g, '');
    return clients.filter((c) => {
      if (kind !== 'all' && c.kind !== kind) return false;
      if (!q) return true;
      if ([c.code, c.name, c.nameEn, ...c.aliases, ...c.emails, ...c.ids].some((v) => v?.toLowerCase().includes(q))) return true;
      return qd.length >= 4 && c.phones.some((p) => p.replace(/\D/g, '').includes(qd));
    });
  }, [clients, query, kind]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Client records</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Confidential. The AI only uses a record after it has verified that the person asking is that client.
          </p>
        </div>
        <input
          ref={picker}
          type="file"
          accept=".xlsx"
          className="hidden"
          aria-label="Client spreadsheet"
          onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => picker.current?.click()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#008069] px-4 py-2 text-sm font-semibold text-white hover:bg-[#075e54] disabled:opacity-60"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          {clients.length ? 'Replace from Excel' : 'Import from Excel'}
        </button>
      </div>

      {error && <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      <div className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <Lock size={16} className="mt-0.5 shrink-0 text-[#008069]" />
        <p>
          When someone asks about their own file on WhatsApp, or joins a Zoom call with the AI, the AI checks whether they are an existing
          client. A WhatsApp number that matches a record needs the registered name. Any other number also needs a registered email, phone or ID
          number. Internal notes and ID numbers are never shared.
        </p>
      </div>

      {!book && !error && <Loader2 className="animate-spin text-slate-400" />}

      {book && !clients.length && (
        <p className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center text-sm text-slate-500">
          No client records yet. Import the office spreadsheet to add them.
        </p>
      )}

      {clients.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
            <label className="relative min-w-[220px] flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE);
                }}
                placeholder="Search by name, code, phone or email"
                aria-label="Search clients"
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#00a884]"
              />
            </label>
            <select
              value={kind}
              onChange={(e) => {
                setKind(e.target.value as typeof kind);
                setLimit(PAGE);
              }}
              aria-label="Client type"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="all">All clients ({clients.length})</option>
              <option value="person">Individuals ({clients.filter((c) => c.kind === 'person').length})</option>
              <option value="company">Companies ({clients.filter((c) => c.kind === 'company').length})</option>
            </select>
          </div>
          <ul className="divide-y divide-slate-100">
            {shown.slice(0, limit).map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  onClick={() => setOpen(c)}
                  className="grid w-full cursor-pointer grid-cols-[3.5rem_1fr] gap-x-3 gap-y-1 px-4 py-3 text-left hover:bg-slate-50 sm:grid-cols-[3.5rem_1fr_1fr_10rem]"
                >
                  <span className="text-sm font-semibold text-slate-400">{c.code}</span>
                  <span className="truncate text-sm font-medium text-slate-900">{c.nameEn || c.name}</span>
                  <span dir="rtl" className="col-start-2 truncate text-right text-sm text-slate-600 sm:col-start-auto">
                    {c.nameEn ? c.name : ''}
                  </span>
                  <span className="col-start-2 text-xs text-slate-500 sm:col-start-auto sm:text-right">{c.phones[0] ?? 'No phone'}</span>
                </button>
              </li>
            ))}
          </ul>
          {!shown.length && <p className="px-5 py-6 text-sm text-slate-500">No clients match your search.</p>}
          {shown.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((l) => l + PAGE)}
              className="w-full cursor-pointer border-t border-slate-100 py-3 text-sm font-semibold text-[#008069] hover:bg-slate-50"
            >
              Show more ({shown.length - limit} left)
            </button>
          )}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => setOpen(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={open.nameEn || open.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-400">
                  Client {open.code} · {open.kind === 'company' ? 'Company' : 'Individual'}
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{open.nameEn || open.name}</h2>
                {open.nameEn && (
                  <p dir="rtl" className="text-left text-sm text-slate-600">
                    {open.name}
                  </p>
                )}
              </div>
              <button type="button" aria-label="Close" onClick={() => setOpen(null)} className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              {(
                [
                  ['Phone', open.phones.join(', ')],
                  ['Email', open.emails.join(', ')],
                  ...Object.entries(open.details),
                  ['Notes (staff only)', open.notes ?? ''],
                ] as [string, string][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[9rem_1fr] gap-3">
                    <dt className="text-slate-500">{k}</dt>
                    <dd dir="auto" className="break-words text-slate-900">
                      {v}
                    </dd>
                  </div>
                ))}
            </dl>
            {open.files.map((f, i) => (
              <div key={i} className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-semibold text-slate-900">
                  {f.ref} {f.kind}
                </p>
                <p dir="auto" className="text-slate-700">
                  {f.subject}
                </p>
                {Object.entries(f.details).map(([k, v]) => (
                  <p key={k} dir="auto" className="text-xs text-slate-500">
                    {k}: {v}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
