import React, { useEffect, useMemo, useState } from 'react';
import { Bot, CheckCircle2, ExternalLink, Eye, EyeOff, Loader2, RefreshCw, Trash2, XCircle } from 'lucide-react';
import { connectionsApi } from '../autopilot/client';
import type { ConnectionField, RelevanceTest } from '../autopilot/types';
import type { TrainingStore } from '../training/store';
import { StatusPill } from './StatusPill';

const DEFAULT_REGION = 'd7b62b';
const DEFAULT_PROJECT = 'ce1ca625-1d96-58be-8d61-584399d3a845';
const KEYS = ['RELEVANCE_API_KEY', 'RELEVANCE_REGION', 'RELEVANCE_PROJECT_ID'];

const inputCls =
  'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100';

const timeAgo = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : new Date(iso).toLocaleString();
};

export function RelevanceCard({
  fields,
  onFields,
  store,
}: {
  fields: ConnectionField[];
  onFields: (f: ConnectionField[]) => void;
  store: TrainingStore;
}) {
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields]);
  const keySaved = !!byKey.get('RELEVANCE_API_KEY')?.set;

  const [key, setKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [region, setRegion] = useState(() => byKey.get('RELEVANCE_REGION')?.preview || DEFAULT_REGION);
  const [project, setProject] = useState(() => byKey.get('RELEVANCE_PROJECT_ID')?.preview || DEFAULT_PROJECT);
  const [test, setTest] = useState<RelevanceTest | null>(null);
  const [choice, setChoice] = useState(store.data.settings.relevanceAgentId);
  const [busy, setBusy] = useState<'' | 'save' | 'push' | 'remove'>('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const agentId = test?.agentId || store.data.settings.relevanceAgentId;
  const agentName = test?.agents.find((a) => a.id === agentId)?.name;
  const live = !!test?.ok && !!agentId;
  const state = test ? (test.ok ? 'connected' : 'failed') : keySaved ? 'untested' : 'empty';

  const runTest = async () => {
    const t = await connectionsApi.testRelevance();
    setTest(t);
    if (t.agentId) setChoice(t.agentId);
    return t;
  };

  const saveAndTest = async () => {
    setBusy('save');
    setError('');
    setNotice('');
    try {
      const values: Record<string, string> = {};
      if (key.trim()) values.RELEVANCE_API_KEY = key.trim();
      if (region.trim() !== (byKey.get('RELEVANCE_REGION')?.preview || DEFAULT_REGION)) values.RELEVANCE_REGION = region.trim();
      if (project.trim() !== (byKey.get('RELEVANCE_PROJECT_ID')?.preview || DEFAULT_PROJECT)) values.RELEVANCE_PROJECT_ID = project.trim();
      if (Object.keys(values).length) {
        onFields(await connectionsApi.save(values));
        setKey('');
      }
      await runTest();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const push = async () => {
    setBusy('push');
    setError('');
    setNotice('');
    try {
      const r = await connectionsApi.pushRelevance(choice);
      store.updateSettings({ relevanceAgentId: r.agentId });
      await runTest();
      setNotice(
        r.created
          ? 'Created the WhatsApp agent in Relevance with your training. Now finish steps 4 and 5 there.'
          : 'The agent now has your latest training. From now on it updates by itself whenever you change Train AI.'
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove the Relevance AI key? The agent keeps answering, but it will stop getting training updates.')) return;
    setBusy('remove');
    try {
      onFields(await connectionsApi.save(Object.fromEntries(KEYS.map((k) => [k, null]))));
      setTest(null);
      setRegion(DEFAULT_REGION);
      setProject(DEFAULT_PROJECT);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    if (keySaved) runTest().catch(() => undefined);
    // Test once when the page opens with a saved key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const steps: React.ReactNode[] = [
    <>
      In Relevance AI, open <strong>Integrations → API keys</strong> (the tab next to Connectors) and create a key. Copy the key,
      region and project shown.
    </>,
    <>
      Paste them here and press <strong>Save and test</strong>.
    </>,
    <>
      Pick your agent, or leave <em>Create a new WhatsApp agent</em>, and press <strong>Send training</strong>. After this, every
      change in Train AI reaches the agent by itself within seconds.
    </>,
    <>
      Open the agent in Relevance → <strong>Triggers</strong> → add <strong>WhatsApp</strong> and choose the firm's number. From
      then on it replies to every client automatically.
    </>,
    <>
      In the agent's <strong>Tools</strong>, add <strong>Gmail: send email</strong> (tells the lawyer),{' '}
      <strong>Google Calendar</strong> (free times and booking), and <strong>Google Sheets</strong> (case status; connect{' '}
      <em>Google (Drive, Sheets)</em> in Connectors first).
    </>,
    <>Send a WhatsApp message to the firm's number from another phone to check.</>,
  ];

  return (
    <section className="soft-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#5b4bdb] text-white">
            <Bot size={20} />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">Relevance AI: WhatsApp auto-reply</h2>
            <p className="text-xs text-slate-500">
              Your Relevance agent answers WhatsApp with the WhatsApp, Gmail and Google Calendar accounts already connected
              there. This dashboard keeps its training up to date.
            </p>
          </div>
        </div>
        <StatusPill state={live ? 'connected' : state} />
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">How to switch it on (about 5 minutes)</p>
          <ol className="mt-3 space-y-2.5">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-50 text-[11px] font-bold text-indigo-700">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200">
            Use one auto-replier per number. While Relevance answers WhatsApp, leave the WhatsApp Cloud API keys in this
            dashboard empty so clients never get two replies.
          </p>
        </div>

        <div className="space-y-3.5">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600">API key</span>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder={keySaved ? `Saved (${byKey.get('RELEVANCE_API_KEY')?.preview}). Paste a new key to replace it.` : 'sk-…'}
                autoComplete="off"
                className={`${inputCls} pr-10 font-mono`}
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2 top-1/2 mt-0.5 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-slate-600"
                aria-label={showKey ? 'Hide key' : 'Show key'}
              >
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>
          <div className="grid grid-cols-[120px_1fr] gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Region</span>
              <input value={region} onChange={(e) => setRegion(e.target.value)} className={`${inputCls} font-mono`} />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Project ID</span>
              <input value={project} onChange={(e) => setProject(e.target.value)} className={`${inputCls} font-mono text-xs`} />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={saveAndTest}
              disabled={!!busy || (!key.trim() && !keySaved)}
              className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              {busy === 'save' && <Loader2 size={14} className="animate-spin" />} Save and test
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

          {test && (
            <p
              className={`flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm ring-1 ${
                test.ok ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'
              }`}
            >
              {test.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : <XCircle size={15} className="mt-0.5 shrink-0" />}
              {test.detail}
            </p>
          )}

          {test?.ok && (
            <div className="space-y-3 rounded-lg border border-slate-200 p-3.5">
              <label className="block">
                <span className="text-xs font-semibold text-slate-600">Agent that answers WhatsApp</span>
                <select value={choice} onChange={(e) => setChoice(e.target.value)} className={inputCls}>
                  <option value="">+ Create a new WhatsApp agent</option>
                  {test.agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                  {choice && !test.agents.some((a) => a.id === choice) && <option value={choice}>{choice}</option>}
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={push}
                  disabled={!!busy}
                  className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
                >
                  {busy === 'push' ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Send training
                </button>
                {test.agentUrl && agentId && (
                  <a
                    href={test.agentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-700"
                  >
                    Open {agentName ? `"${agentName}"` : 'the agent'} in Relevance <ExternalLink size={13} />
                  </a>
                )}
              </div>
              {agentId && (
                <p className="text-xs text-slate-500">
                  {test.lastSync
                    ? `${test.lastSync.ok ? 'Last update' : 'Last update failed'} ${timeAgo(test.lastSync.at)}${test.lastSync.ok ? '' : `: ${test.lastSync.detail}`}. `
                    : ''}
                  Training changes are sent automatically.
                </p>
              )}
            </div>
          )}

          {notice && <p className="text-sm text-emerald-700">{notice}</p>}
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
        </div>
      </div>
    </section>
  );
}
