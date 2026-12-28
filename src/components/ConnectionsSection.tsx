import React, { useEffect, useMemo, useState } from 'react';
import { Database, ExternalLink, Eye, EyeOff, FolderOpen, Loader2, MessageCircle, Mic, Sparkles, Trash2, Video } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { connectionsApi } from '../autopilot/client';
import type { AutopilotStatus, ConnectionField } from '../autopilot/types';
import type { TrainingStore } from '../training/store';
import type { NavPage } from '../types';
import { StatusPill } from './StatusPill';
import { GoogleCard } from './GoogleCard';
import { RelevanceCard } from './RelevanceCard';

interface FieldDef {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
  help?: string;
  optional?: boolean;
}

const ZOOM_FIELDS: FieldDef[] = [
  { key: 'ZOOM_ACCOUNT_ID', label: 'Account ID', placeholder: 'e.g. AbC1dEfGhIjKlMnOpQ' },
  { key: 'ZOOM_CLIENT_ID', label: 'Client ID', placeholder: 'e.g. xYz123AbCdEfGh' },
  { key: 'ZOOM_CLIENT_SECRET', label: 'Client Secret', placeholder: 'Paste the client secret', secret: true },
  {
    key: 'ZOOM_USER_ID',
    label: 'Meeting host',
    placeholder: 'lawyer@almahy.ae',
    optional: true,
    help: 'Email of the licensed Zoom user who hosts client meetings. Leave empty to use the account owner.',
  },
];

const ZOOM_STEPS: React.ReactNode[] = [
  <>
    Open{' '}
    <a href="https://marketplace.zoom.us/" target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">
      marketplace.zoom.us
    </a>{' '}
    and sign in with the Zoom <strong>account owner or admin</strong>.
  </>,
  <>
    Click <strong>Develop → Build App</strong>, choose <strong>Server-to-Server OAuth App</strong>, and name it{' '}
    <em>Almahy AI</em>.
  </>,
  <>
    On <strong>App Credentials</strong>, copy the <strong>Account ID</strong>, <strong>Client ID</strong> and{' '}
    <strong>Client Secret</strong> into the boxes here.
  </>,
  <>
    On <strong>Information</strong>, fill in the company name and a contact name and email.
  </>,
  <>
    On <strong>Scopes</strong>, click <strong>Add Scopes</strong> and tick <em>Meeting → Create a meeting for a user</em>{' '}
    (<code>meeting:write:meeting:admin</code>). Optional: <em>User → View a user</em> (
    <code>user:read:user:admin</code>) so the test can confirm the host.
  </>,
  <>
    On <strong>Activation</strong>, click <strong>Activate your app</strong>. Then press <strong>Save and test</strong> below.
  </>,
];

function FieldInput({
  def,
  field,
  value,
  onChange,
}: {
  def: FieldDef;
  field?: ConnectionField;
  value: string;
  onChange: (v: string) => void;
}) {
  const [show, setShow] = useState(false);
  const savedSecret = def.secret && field?.set;
  return (
    <label className="block">
      <span className="flex items-center justify-between text-xs font-semibold text-slate-600">
        <span>
          {def.label}
          {def.optional && <span className="ml-1 font-normal text-slate-400">(optional)</span>}
        </span>
        {field?.source === 'server' && (
          <span className="font-normal text-slate-400">set on the server · a value saved here replaces it</span>
        )}
      </span>
      <div className="relative mt-1">
        <input
          type={def.secret && !show ? 'password' : 'text'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          placeholder={savedSecret ? `Saved (${field?.preview}). Type to replace.` : def.placeholder}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-9 font-mono text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        {def.secret && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-slate-700"
            aria-label={show ? 'Hide' : 'Show'}
          >
            {show ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        )}
      </div>
      {def.help && <span className="mt-1 block text-[11px] text-slate-400">{def.help}</span>}
    </label>
  );
}

function ZoomCard({ fields, onFields }: { fields: ConnectionField[]; onFields: (f: ConnectionField[]) => void }) {
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields]);
  const initial = () =>
    Object.fromEntries(ZOOM_FIELDS.map((d) => [d.key, d.secret ? '' : byKey.get(d.key)?.preview ?? '']));
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [busy, setBusy] = useState<'' | 'save' | 'meeting' | 'remove'>('');
  const [result, setResult] = useState<{ ok: boolean; detail: string } | null>(null);
  const [meeting, setMeeting] = useState('');
  const [error, setError] = useState('');

  const required = ZOOM_FIELDS.filter((d) => !d.optional);
  const complete = required.every((d) => byKey.get(d.key)?.set || values[d.key].trim());
  const anySet = ZOOM_FIELDS.some((d) => byKey.get(d.key)?.set);
  const state = result ? (result.ok ? 'connected' : 'failed') : anySet && complete ? 'untested' : 'empty';

  const changes = () => {
    const out: Record<string, string> = {};
    for (const d of ZOOM_FIELDS) {
      const v = values[d.key].trim();
      if (d.secret) {
        if (v) out[d.key] = v;
      } else if (v !== (byKey.get(d.key)?.preview ?? '')) {
        out[d.key] = v;
      }
    }
    return out;
  };

  const saveAndTest = async () => {
    setBusy('save');
    setError('');
    setMeeting('');
    try {
      const diff = changes();
      if (Object.keys(diff).length) {
        const next = await connectionsApi.save(diff);
        onFields(next);
        setValues((v) => ({ ...v, ...Object.fromEntries(ZOOM_FIELDS.filter((d) => d.secret).map((d) => [d.key, ''])) }));
      }
      setResult(await connectionsApi.testZoom());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const testMeeting = async () => {
    setBusy('meeting');
    setError('');
    try {
      const m = await connectionsApi.zoomTestMeeting();
      setMeeting(m.joinUrl);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove the Zoom connection? Automatic bookings will stop creating Zoom links.')) return;
    setBusy('remove');
    try {
      const next = await connectionsApi.save(Object.fromEntries(ZOOM_FIELDS.map((d) => [d.key, null])));
      onFields(next);
      setValues(Object.fromEntries(ZOOM_FIELDS.map((d) => [d.key, ''])));
      setResult(null);
      setMeeting('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    if (anySet && complete && !result) {
      connectionsApi.testZoom().then(setResult).catch(() => undefined);
    }
    // Test once when the page opens with saved keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="soft-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#0b5cff] text-white">
            <Video size={20} />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">Zoom</h2>
            <p className="text-xs text-slate-500">Creates a Zoom link for every meeting the assistant books.</p>
          </div>
        </div>
        <StatusPill state={state} />
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">How to get these (about 5 minutes)</p>
          <ol className="mt-3 space-y-2.5">
            {ZOOM_STEPS.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-50 text-[11px] font-bold text-indigo-700">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <a
            href="https://developers.zoom.us/docs/internal-apps/s2s-oauth/"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700"
          >
            Zoom's guide <ExternalLink size={12} />
          </a>
        </div>

        <div className="space-y-3.5">
          {ZOOM_FIELDS.map((d) => (
            <FieldInput
              key={d.key}
              def={d}
              field={byKey.get(d.key)}
              value={values[d.key]}
              onChange={(v) => setValues((x) => ({ ...x, [d.key]: v }))}
            />
          ))}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={saveAndTest}
              disabled={!!busy || !complete}
              className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              {busy === 'save' && <Loader2 size={14} className="animate-spin" />} Save and test
            </button>
            <button
              onClick={testMeeting}
              disabled={!!busy || result?.ok !== true}
              title={result?.ok ? 'Creates a real meeting tomorrow that you can delete afterwards' : 'Connect Zoom first'}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === 'meeting' && <Loader2 size={14} className="animate-spin" />} Create a test meeting
            </button>
            {anySet && (
              <button
                onClick={remove}
                disabled={!!busy}
                className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>

          {result && (
            <p
              className={`rounded-lg px-3 py-2.5 text-sm ring-1 ${
                result.ok ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'
              }`}
            >
              {result.detail}
            </p>
          )}
          {meeting && (
            <p className="rounded-lg bg-sky-50 px-3 py-2.5 text-sm text-sky-800 ring-1 ring-sky-200">
              Test meeting created for tomorrow:{' '}
              <a href={meeting} target="_blank" rel="noreferrer" className="break-all font-semibold underline">
                {meeting}
              </a>
              . You can delete it in Zoom.
            </p>
          )}
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
        </div>
      </div>
    </section>
  );
}

const RECALL_FIELDS: FieldDef[] = [
  { key: 'RECALL_API_KEY', label: 'Recall.ai API key', placeholder: 'Paste the API key', secret: true },
  {
    key: 'RECALL_REGION',
    label: 'Region',
    placeholder: 'us-west-2',
    optional: true,
    help: 'Pay-as-you-go accounts: us-west-2 (default). Otherwise the region shown in your Recall.ai dashboard address.',
  },
];

const RECALL_STEPS: React.ReactNode[] = [
  <>
    Sign up at{' '}
    <a href="https://us-west-2.recall.ai/" target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">
      us-west-2.recall.ai
    </a>{' '}
    (pay as you go, about $0.60 per meeting hour) and add a payment card.
  </>,
  <>
    Open <strong>Agents → OpenAI</strong> and save the same OpenAI API key this dashboard uses. The AI's voice runs on OpenAI's realtime
    model (about $1 to $3 per meeting hour on your OpenAI bill).
  </>,
  <>
    Open <strong>API Keys</strong>, create a key, and paste it here. Then press <strong>Save and test</strong>.
  </>,
  <>
    Press <strong>Try it now</strong>, open the link, and talk to the receptionist yourself before clients meet it.
  </>,
];

function RecallCard({ fields, onFields }: { fields: ConnectionField[]; onFields: (f: ConnectionField[]) => void }) {
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(RECALL_FIELDS.map((d) => [d.key, d.secret ? '' : byKey.get(d.key)?.preview ?? '']))
  );
  const [busy, setBusy] = useState<'' | 'save' | 'try' | 'remove'>('');
  const [result, setResult] = useState<{ ok: boolean; detail: string } | null>(null);
  const [call, setCall] = useState('');
  const [error, setError] = useState('');

  const keySet = Boolean(byKey.get('RECALL_API_KEY')?.set);
  const complete = keySet || Boolean(values.RECALL_API_KEY.trim());
  const state = result ? (result.ok ? 'connected' : 'failed') : keySet ? 'untested' : 'empty';

  const saveAndTest = async () => {
    setBusy('save');
    setError('');
    try {
      const diff: Record<string, string> = {};
      if (values.RECALL_API_KEY.trim()) diff.RECALL_API_KEY = values.RECALL_API_KEY.trim();
      if (values.RECALL_REGION.trim() !== (byKey.get('RECALL_REGION')?.preview ?? '')) diff.RECALL_REGION = values.RECALL_REGION.trim();
      if (Object.keys(diff).length) {
        onFields(await connectionsApi.save(diff));
        setValues((v) => ({ ...v, RECALL_API_KEY: '' }));
      }
      setResult(await connectionsApi.testRecall());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const tryNow = async () => {
    setBusy('try');
    setError('');
    setCall('');
    try {
      setCall((await connectionsApi.tryReceptionist()).joinUrl);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove Recall.ai? The AI receptionist will stop joining Zoom calls.')) return;
    setBusy('remove');
    try {
      onFields(await connectionsApi.save({ RECALL_API_KEY: null, RECALL_REGION: null }));
      setValues({ RECALL_API_KEY: '', RECALL_REGION: '' });
      setResult(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    if (keySet) connectionsApi.testRecall().then(setResult).catch(() => undefined);
    // Test once when the page opens with a saved key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="soft-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#008069] text-white">
            <Mic size={20} />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">AI receptionist in Zoom calls (Recall.ai)</h2>
            <p className="text-xs text-slate-500">
              An AI voice joins each booked Zoom call, welcomes the client and takes the case details until the lawyer joins.
            </p>
          </div>
        </div>
        <StatusPill state={state} />
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">How to set it up (about 5 minutes)</p>
          <ol className="mt-3 space-y-2.5">
            {RECALL_STEPS.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-50 text-[11px] font-bold text-indigo-700">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-200">
            Calls with the receptionist skip Zoom's waiting room, so the AI and the client can talk before the lawyer
            arrives. The AI never gives legal advice and hands over when the lawyer introduces themselves.
          </p>
        </div>

        <div className="space-y-3.5">
          {RECALL_FIELDS.map((d) => (
            <FieldInput
              key={d.key}
              def={d}
              field={byKey.get(d.key)}
              value={values[d.key]}
              onChange={(v) => setValues((x) => ({ ...x, [d.key]: v }))}
            />
          ))}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={saveAndTest}
              disabled={!!busy || !complete}
              className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              {busy === 'save' && <Loader2 size={14} className="animate-spin" />} Save and test
            </button>
            <button
              onClick={tryNow}
              disabled={!!busy || result?.ok !== true}
              title={result?.ok ? 'Starts a Zoom call now with the AI receptionist in it' : 'Connect Recall.ai first'}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === 'try' && <Loader2 size={14} className="animate-spin" />} Try it now
            </button>
            {keySet && (
              <button
                onClick={remove}
                disabled={!!busy}
                className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>
          {result && (
            <p
              className={`rounded-lg px-3 py-2.5 text-sm ring-1 ${
                result.ok ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'
              }`}
            >
              {result.detail}
            </p>
          )}
          {call && (
            <p className="rounded-lg bg-sky-50 px-3 py-2.5 text-sm text-sky-800 ring-1 ring-sky-200">
              Test call started. Open{' '}
              <a href={call} target="_blank" rel="noreferrer" className="break-all font-semibold underline">
                {call}
              </a>{' '}
              and say hello. The receptionist joins within a minute or two.
            </p>
          )}
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
        </div>
      </div>
    </section>
  );
}

const MONGO_FIELDS: FieldDef[] = [
  { key: 'MONGODB_PASSWORD', label: 'Database password', placeholder: 'Password of almahy_user', secret: true },
  {
    key: 'MONGODB_URI',
    label: 'Connection string',
    placeholder: 'mongodb+srv://almahy_user:<db_password>@almahyai.dritmm.mongodb.net/',
    secret: true,
    optional: true,
    help: 'Leave empty to use the almahyai cluster.',
  },
];

function MongoCard({ fields, onFields }: { fields: ConnectionField[]; onFields: (f: ConnectionField[]) => void }) {
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields]);
  const [values, setValues] = useState<Record<string, string>>({ MONGODB_PASSWORD: '', MONGODB_URI: '' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; detail: string } | null>(null);
  const saved = MONGO_FIELDS.some((d) => byKey.get(d.key)?.set);
  const typed = MONGO_FIELDS.some((d) => values[d.key].trim());
  const state = result ? (result.ok ? 'connected' : 'failed') : saved ? 'untested' : 'empty';

  const saveAndTest = async () => {
    setBusy(true);
    try {
      const diff = Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim()).map(([k, v]) => [k, v.trim()]));
      if (Object.keys(diff).length) {
        onFields(await connectionsApi.save(diff));
        setValues({ MONGODB_PASSWORD: '', MONGODB_URI: '' });
      }
      setResult(await connectionsApi.testMongo());
    } catch (e) {
      setResult({ ok: false, detail: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="soft-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <Database size={20} />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">Database (MongoDB)</h2>
            <p className="text-xs text-slate-500">Chats, training, the activity log, client records and meeting transcripts are saved in MongoDB.</p>
          </div>
        </div>
        <StatusPill state={state} />
      </div>
      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.1fr]">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
          <li>
            In MongoDB Atlas, open <strong>Network Access</strong> and allow access from anywhere (<code>0.0.0.0/0</code>), so the live website can connect.
          </li>
          <li>
            Enter the password of the database user <strong>almahy_user</strong> and press <strong>Save and test</strong>.
          </li>
        </ol>
        <div className="space-y-3.5">
          {MONGO_FIELDS.map((d) => (
            <FieldInput key={d.key} def={d} field={byKey.get(d.key)} value={values[d.key]} onChange={(v) => setValues((x) => ({ ...x, [d.key]: v }))} />
          ))}
          <button onClick={saveAndTest} disabled={busy || (!saved && !typed)} className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold">
            {busy && <Loader2 size={14} className="animate-spin" />} Save and test
          </button>
          {result && (
            <p className={`rounded-lg px-3 py-2.5 text-sm ring-1 ${result.ok ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'}`}>
              {result.detail}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

const GREEN_FIELDS: FieldDef[] = [
  { key: 'GREENAPI_ID_INSTANCE', label: 'Instance ID (idInstance)', placeholder: 'e.g. 7103123456' },
  { key: 'GREENAPI_TOKEN', label: 'API token (apiTokenInstance)', placeholder: 'Paste the API token', secret: true },
  {
    key: 'GREENAPI_URL',
    label: 'API URL (apiUrl)',
    placeholder: 'https://7103.api.greenapi.com',
    optional: true,
    help: 'Shown next to the token in the Green API console.',
  },
];

const GREEN_STEPS: React.ReactNode[] = [
  <>
    Sign up at{' '}
    <a href="https://console.green-api.com/" target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">
      console.green-api.com
    </a>{' '}
    and create an instance (choose a paid plan so there is no chat limit).
  </>,
  <>
    Open the instance and scan its QR code with WhatsApp on the firm's phone: <strong>Settings → Linked devices → Link a device</strong>.
  </>,
  <>
    Copy <strong>idInstance</strong>, <strong>apiTokenInstance</strong> and <strong>apiUrl</strong> into the boxes here, then press{' '}
    <strong>Save and test</strong>.
  </>,
  <>
    Save the keys on the live website so WhatsApp is answered there, even when this computer is off. Every chat shows in the Inbox.
  </>,
];

function GreenApiCard({ fields, onFields }: { fields: ConnectionField[]; onFields: (f: ConnectionField[]) => void }) {
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(GREEN_FIELDS.map((d) => [d.key, d.secret ? '' : byKey.get(d.key)?.preview ?? '']))
  );
  const [busy, setBusy] = useState<'' | 'save' | 'remove'>('');
  const [result, setResult] = useState<{ ok: boolean; detail: string } | null>(null);
  const [error, setError] = useState('');

  const complete = GREEN_FIELDS.filter((d) => !d.optional).every((d) => byKey.get(d.key)?.set || values[d.key].trim());
  const anySet = GREEN_FIELDS.some((d) => byKey.get(d.key)?.set);
  const state = result ? (result.ok ? 'connected' : 'failed') : anySet && complete ? 'untested' : 'empty';

  const saveAndTest = async () => {
    setBusy('save');
    setError('');
    try {
      const diff: Record<string, string> = {};
      for (const d of GREEN_FIELDS) {
        const v = values[d.key].trim();
        if (d.secret ? v : v !== (byKey.get(d.key)?.preview ?? '')) diff[d.key] = v;
      }
      if (Object.keys(diff).length) {
        onFields(await connectionsApi.save(diff));
        setValues((v) => ({ ...v, GREENAPI_TOKEN: '' }));
      }
      setResult(await connectionsApi.testGreenApi());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove the Green API connection? This dashboard will stop answering WhatsApp.')) return;
    setBusy('remove');
    try {
      onFields(await connectionsApi.save(Object.fromEntries(GREEN_FIELDS.map((d) => [d.key, null]))));
      setValues(Object.fromEntries(GREEN_FIELDS.map((d) => [d.key, ''])));
      setResult(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    if (anySet && complete && !result) connectionsApi.testGreenApi().then(setResult).catch(() => undefined);
    // Test once when the page opens with saved keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="soft-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#25d366] text-white">
            <MessageCircle size={20} />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">WhatsApp instant replies (Green API)</h2>
            <p className="text-xs text-slate-500">Answers every message within seconds instead of about a minute through Relevance AI.</p>
          </div>
        </div>
        <StatusPill state={state} />
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">How to connect (about 10 minutes)</p>
          <ol className="mt-3 space-y-2.5">
            {GREEN_STEPS.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-50 text-[11px] font-bold text-indigo-700">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-200">
            Use one auto-replier per number: once this is connected, remove the WhatsApp tool from the Relevance agent so
            clients don't get two replies.
          </p>
        </div>

        <div className="space-y-3.5">
          {GREEN_FIELDS.map((d) => (
            <FieldInput
              key={d.key}
              def={d}
              field={byKey.get(d.key)}
              value={values[d.key]}
              onChange={(v) => setValues((x) => ({ ...x, [d.key]: v }))}
            />
          ))}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={saveAndTest}
              disabled={!!busy || !complete}
              className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              {busy === 'save' && <Loader2 size={14} className="animate-spin" />} Save and test
            </button>
            {anySet && (
              <button
                onClick={remove}
                disabled={!!busy}
                className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>

          {result && (
            <p
              className={`rounded-lg px-3 py-2.5 text-sm ring-1 ${
                result.ok ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'
              }`}
            >
              {result.detail}
            </p>
          )}
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
        </div>
      </div>
    </section>
  );
}

function NextRow({ icon: Icon, name, desc, ok }: { icon: LucideIcon; name: string; desc: string; ok: boolean }) {
  return (
    <li className="flex items-center gap-3 px-6 py-3.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-500">
        <Icon size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{name}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
      <StatusPill state={ok ? 'connected' : 'empty'} />
    </li>
  );
}

const IMAGEKIT_FIELDS: FieldDef[] = [
  { key: 'IMAGEKIT_ID', label: 'ImageKit ID', placeholder: 'e.g. your_imagekit_id' },
  { key: 'IMAGEKIT_URL_ENDPOINT', label: 'URL endpoint', placeholder: 'https://ik.imagekit.io/your_imagekit_id' },
  { key: 'IMAGEKIT_PUBLIC_KEY', label: 'Public key', placeholder: 'public_...' },
  { key: 'IMAGEKIT_PRIVATE_KEY', label: 'Private key', placeholder: 'Paste the private key', secret: true },
];

function ImageKitCard({ fields, onFields }: { fields: ConnectionField[]; onFields: (f: ConnectionField[]) => void }) {
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(IMAGEKIT_FIELDS.map((d) => [d.key, d.secret ? '' : byKey.get(d.key)?.preview ?? '']))
  );
  const [busy, setBusy] = useState<'' | 'save' | 'remove'>('');
  const [result, setResult] = useState<{ ok: boolean; detail: string } | null>(null);
  const [error, setError] = useState('');

  const keySet = Boolean(byKey.get('IMAGEKIT_PRIVATE_KEY')?.set && byKey.get('IMAGEKIT_URL_ENDPOINT')?.set);
  const complete = keySet || Boolean(values.IMAGEKIT_PRIVATE_KEY.trim() && values.IMAGEKIT_URL_ENDPOINT.trim());
  const state = result ? (result.ok ? 'connected' : 'failed') : keySet ? 'untested' : 'empty';

  const saveAndTest = async () => {
    setBusy('save');
    setError('');
    try {
      const diff: Record<string, string> = {};
      for (const d of IMAGEKIT_FIELDS) {
        const next = values[d.key].trim();
        if (d.secret) {
          if (next) diff[d.key] = next;
        } else if (next !== (byKey.get(d.key)?.preview ?? '')) {
          diff[d.key] = next;
        }
      }
      if (Object.keys(diff).length) {
        onFields(await connectionsApi.save(diff));
        setValues((v) => ({ ...v, IMAGEKIT_PRIVATE_KEY: '' }));
      }
      setResult(await connectionsApi.testImageKit());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove ImageKit? New chat files will stay only on this server.')) return;
    setBusy('remove');
    try {
      onFields(await connectionsApi.save(Object.fromEntries(IMAGEKIT_FIELDS.map((d) => [d.key, null]))));
      setValues(Object.fromEntries(IMAGEKIT_FIELDS.map((d) => [d.key, ''])));
      setResult(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    if (keySet) connectionsApi.testImageKit().then(setResult).catch(() => undefined);
    // Test once when the page opens with saved keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="soft-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-700 text-white">
            <FolderOpen size={20} />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">Chat files (ImageKit)</h2>
            <p className="text-xs text-slate-500">
              WhatsApp photos, videos and PDFs are saved here as private files, so the dashboard can open them later.
            </p>
          </div>
        </div>
        <StatusPill state={state} />
      </div>

      <div className="space-y-3.5 p-6">
        {IMAGEKIT_FIELDS.map((d) => (
          <FieldInput
            key={d.key}
            def={d}
            field={byKey.get(d.key)}
            value={values[d.key]}
            onChange={(v) => setValues((x) => ({ ...x, [d.key]: v }))}
          />
        ))}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            onClick={saveAndTest}
            disabled={!!busy || !complete}
            className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
          >
            {busy === 'save' && <Loader2 size={14} className="animate-spin" />} Save and test
          </button>
          {keySet && (
            <button
              onClick={remove}
              disabled={!!busy}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {busy === 'remove' ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Remove
            </button>
          )}
        </div>
        {result && (
          <p
            className={`rounded-lg px-3 py-2.5 text-sm ring-1 ${
              result.ok ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'
            }`}
          >
            {result.detail}
          </p>
        )}
        {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
      </div>
    </section>
  );
}

export function ConnectionsSection({
  status,
  store,
  onNavigate,
}: {
  status: AutopilotStatus | null;
  store: TrainingStore;
  onNavigate: (p: NavPage) => void;
}) {
  const [fields, setFields] = useState<ConnectionField[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    connectionsApi
      .list()
      .then(setFields)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Connections</h1>
        <p className="mt-1 text-sm text-slate-500">
          Link the firm's accounts once. Keys are stored on the server only and are never shown again in the browser.
        </p>
      </div>

      {error && <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
      {!fields && !error && (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 size={14} className="animate-spin" /> Loading
        </p>
      )}
      {fields && <GreenApiCard fields={fields} onFields={setFields} />}
      {fields && <RelevanceCard fields={fields} onFields={setFields} store={store} />}
      {fields && <ZoomCard fields={fields} onFields={setFields} />}
      {fields && <RecallCard fields={fields} onFields={setFields} />}
      {fields && <MongoCard fields={fields} onFields={setFields} />}
      {fields && <ImageKitCard fields={fields} onFields={setFields} />}
      {fields && <GoogleCard fields={fields} onFields={setFields} store={store} />}

      <section className="soft-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="font-bold text-slate-900">Next to connect</h2>
          <button onClick={() => onNavigate('autopilot')} className="cursor-pointer text-xs font-semibold text-indigo-700">
            Full checklist on Autopilot →
          </button>
        </div>
        <ul className="divide-y divide-slate-100">
          <NextRow
            icon={MessageCircle}
            name="WhatsApp Business"
            desc="Only needed if this dashboard answers WhatsApp itself instead of Relevance AI."
            ok={!!status && status.whatsapp.token && status.whatsapp.appSecret && status.whatsapp.verifyToken}
          />
          <NextRow
            icon={Sparkles}
            name="AI (OpenAI, Gemini or Relevance AI)"
            desc="Writes replies beyond the answers you taught word for word."
            ok={!!status?.ai.provider}
          />
        </ul>
      </section>
    </div>
  );
}
