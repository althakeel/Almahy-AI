import React, { useCallback, useEffect, useState } from 'react';
import { Bot, Check, Copy, ExternalLink, FileText, Loader2, Send, Sparkles, Video } from 'lucide-react';
import { autopilotApi } from '../autopilot/client';
import { useLiveRefresh } from '../autopilot/live';
import type { AutopilotStatus, ConversationSummary, MeetingDraft, MeetingInfo, MeetingRecord } from '../autopilot/types';
import type { TrainingStore } from '../training/store';
import type { NavOpts, NavPage } from '../types';

const input =
  'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/15';
const label = 'block text-xs font-semibold text-slate-600';

const uaeTime = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dubai',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso));

function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(url).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
    >
      {done ? <Check size={13} /> : <Copy size={13} />} {done ? 'Copied' : 'Copy link'}
    </button>
  );
}

function JoinLink({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-lg bg-[#008069] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#075e54]"
    >
      <ExternalLink size={13} /> Open Zoom
    </a>
  );
}

function MeetingNotes({ record, ended }: { record: MeetingRecord; ended: boolean }) {
  const [open, setOpen] = useState(false);
  if (record.status === 'pending') {
    return ended ? <p className="mt-3 text-xs text-slate-500">The AI is preparing the notes of this meeting…</p> : null;
  }
  if (record.status === 'none') return <p className="mt-3 text-xs text-slate-500">Nothing was said in this meeting, so there are no notes.</p>;
  return (
    <div className="mt-3 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
      <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
        <FileText size={13} className="text-[#00a884]" /> Meeting notes
      </p>
      <p dir="auto" className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
        {record.notes}
      </p>
      {record.transcript && (
        <>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="mt-3 cursor-pointer text-xs font-semibold text-[#008069] underline"
          >
            {open ? 'Hide full transcript' : 'Show full transcript'}
          </button>
          {open && (
            <p dir="auto" className="mt-2 max-h-96 overflow-y-auto whitespace-pre-line rounded-md bg-white p-3 text-xs leading-relaxed text-slate-700 ring-1 ring-slate-200">
              {record.transcript}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export function MeetingsSection({
  store,
  live,
  onNavigate,
}: {
  store: TrainingStore;
  live: AutopilotStatus | null;
  onNavigate: (page: NavPage, opts?: NavOpts) => void;
}) {
  const staff = (store.data.whatsappRoutes ?? []).filter((r) => r.enabled);
  const blank = (): MeetingDraft => ({
    convId: '',
    clientName: '',
    clientPhone: '',
    title: '',
    agenda: '',
    notes: '',
    start: '',
    minutes: Math.max(15, store.data.settings.slotMinutes || 30),
    staffId: staff.length === 1 ? staff[0].id : '',
    lang: 'EN',
  });

  const [text, setText] = useState('');
  const [chat, setChat] = useState<{ from: 'me' | 'ai'; text: string }[]>([]);
  const [draft, setDraft] = useState<MeetingDraft | null>(null);
  const [sendWhatsApp, setSendWhatsApp] = useState(true);
  const [aiChoice, setAiChoice] = useState<boolean | null>(null);
  const [sending, setSending] = useState('');
  const recallOn = live ? live.recall : false;
  const withAi = recallOn && (aiChoice ?? store.data.settings.zoomVoiceAgent);
  const [busy, setBusy] = useState<'' | 'plan' | 'create'>('');
  const [error, setError] = useState('');
  const [created, setCreated] = useState<{ meeting: MeetingInfo; sent: boolean; problem?: string } | null>(null);
  const [clients, setClients] = useState<ConversationSummary[]>([]);
  const [meetings, setMeetings] = useState<MeetingInfo[] | null>(null);

  const load = useCallback(() => {
    autopilotApi.meetings().then(setMeetings).catch(() => setMeetings((m) => m ?? []));
    autopilotApi
      .conversations()
      .then((list) =>
        setClients(list.filter((c) => !c.test && !c.clientPhone.includes('@')).sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt)))
      )
      .catch(() => undefined);
  }, []);
  useEffect(load, [load]);
  useLiveRefresh(['conversations'], load, 3000);
  const watching = (meetings ?? []).some((m) => m.record?.status === 'pending' && m.phase !== 'upcoming');
  useEffect(() => {
    if (!watching) return;
    const t = setInterval(() => void autopilotApi.meetings().then(setMeetings).catch(() => undefined), 30_000);
    return () => clearInterval(t);
  }, [watching]);

  const sendAi = async (convId: string) => {
    setSending(convId);
    setError('');
    try {
      setMeetings(await autopilotApi.addReceptionist(convId));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending('');
    }
  };

  const set = (patch: Partial<MeetingDraft>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  const ask = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const request = text.trim();
    if (!request || busy) return;
    setBusy('plan');
    setError('');
    setCreated(null);
    setChat((c) => [...c, { from: 'me', text: request }]);
    setText('');
    try {
      const r = await autopilotApi.planMeeting(request, draft ?? undefined);
      setDraft(r.draft);
      setChat((c) => [...c, { from: 'ai', text: r.message }]);
    } catch (err) {
      setError((err as Error).message);
      setChat((c) => c.slice(0, -1));
      setText(request);
    } finally {
      setBusy('');
    }
  };

  const reset = () => {
    setDraft(null);
    setChat([]);
    setText('');
    setError('');
    setSendWhatsApp(true);
    setAiChoice(null);
  };

  const create = async () => {
    if (!draft || busy) return;
    setBusy('create');
    setError('');
    try {
      const r = await autopilotApi.createMeeting(draft, sendWhatsApp && Boolean(draft.clientPhone.trim()), withAi);
      setCreated(r);
      reset();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  const pickClient = (id: string) => {
    const c = clients.find((x) => x.id === id);
    if (!c) return set({ convId: '', clientName: '', clientPhone: '' });
    set({
      convId: c.id,
      clientName: c.clientName,
      clientPhone: c.clientPhone,
      lang: c.lang,
      staffId: draft?.staffId || staff.find((r) => r.staffName === c.staffName)?.id || '',
      notes: draft?.notes || c.caseDetails || '',
    });
  };

  const zoomOff = live ? !live.zoom : false;
  const chosen = draft?.convId ? clients.find((c) => c.id === draft.convId) : undefined;
  const clash = chosen?.meetingEndsAt && Date.parse(chosen.meetingEndsAt) > Date.now() ? chosen.meetingStartsAt : undefined;
  const upcoming = (meetings ?? []).filter((m) => m.phase !== 'ended');
  const past = (meetings ?? []).filter((m) => m.phase === 'ended').reverse();
  const sample = clients.find((c) => c.clientName)?.clientName.split(/\s+/)[0] || 'Ahmed';

  const card = (m: MeetingInfo) => (
    <li key={m.convId} className="px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{m.clientName}</p>
          <p className="text-xs text-slate-500">
            {uaeTime(m.start)} UAE · {Math.round((Date.parse(m.end) - Date.parse(m.start)) / 60_000)} min
            {staff.some((r) => r.staffName === m.staffName) ? ` · ${m.staffName}` : ''}
          </p>
        </div>
        {m.phase === 'live' && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Now</span>}
      </div>
      {m.title && <p className="mt-2 text-sm font-medium text-slate-800">{m.title}</p>}
      {m.agenda && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{m.agenda}</p>}
      {m.notes && <p className="mt-1 whitespace-pre-line text-xs text-slate-500">About the client: {m.notes}</p>}
      {m.ai && m.phase !== 'ended' && (
        <p className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${m.ai.code === 'fatal' ? 'text-rose-700' : 'text-[#075e54]'}`}>
          <Bot size={14} /> AI receptionist: {m.ai.label}
          {m.ai.detail ? ` (${m.ai.detail})` : ''}
          {m.ai.code === 'in_waiting_room' ? '. Admit it in Zoom.' : ''}
        </p>
      )}
      {m.record && <MeetingNotes record={m.record} ended={m.phase === 'ended'} />}
      {m.phase !== 'ended' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <JoinLink url={m.joinUrl} />
          <CopyLink url={m.joinUrl} />
          {recallOn && (!m.ai || m.ai.code === 'fatal') && Date.parse(m.end) > Date.now() && (
            <button
              type="button"
              disabled={Boolean(sending)}
              onClick={() => void sendAi(m.convId)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {sending === m.convId ? <Loader2 size={13} className="animate-spin" /> : <Bot size={13} />} Send AI receptionist
            </button>
          )}
        </div>
      )}
    </li>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Zoom meetings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tell the AI who the meeting is with and what it is about. It prepares the meeting, and you check it before it is created.
        </p>
      </div>

      {zoomOff && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Connect Zoom to create meetings.
          <button
            onClick={() => onNavigate('integrations', { integrationId: 'zoom' })}
            className="cursor-pointer rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Open Connections
          </button>
        </div>
      )}

      {created && (
        <section className="rounded-xl bg-emerald-50 p-5 ring-1 ring-emerald-200" role="status">
          <p className="font-semibold text-emerald-900">
            Zoom meeting created for {created.meeting.clientName}, {uaeTime(created.meeting.start)} UAE.
          </p>
          <p className="mt-1 text-sm text-emerald-800">
            {created.sent
              ? 'The link was sent to the client on WhatsApp.'
              : created.problem
              ? `The link could not be sent on WhatsApp: ${created.problem}`
              : 'Share the link with the client yourself.'}
          </p>
          {created.meeting.ai && <p className="mt-1 text-sm text-emerald-800">The AI receptionist will join and greet the client.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <JoinLink url={created.meeting.joinUrl} />
            <CopyLink url={created.meeting.joinUrl} />
          </div>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="soft-card p-5">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <Sparkles size={17} className="text-[#00a884]" /> Tell the AI about the meeting
            </h2>
            {chat.length > 0 && (
              <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
                {chat.map((m, i) => (
                  <p
                    key={i}
                    dir="auto"
                    className={`max-w-[85%] whitespace-pre-line rounded-xl px-3.5 py-2 text-sm ${
                      m.from === 'me' ? 'ml-auto bg-[#d9fdd3] text-slate-900' : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {m.text}
                  </p>
                ))}
                {busy === 'plan' && (
                  <p className="flex items-center gap-2 text-sm text-slate-500">
                    <Loader2 size={14} className="animate-spin" /> Preparing the meeting…
                  </p>
                )}
              </div>
            )}
            <form onSubmit={ask} className="mt-4">
              <textarea
                aria-label="Tell the AI about the meeting"
                dir="auto"
                rows={3}
                value={text}
                maxLength={4000}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void ask();
                  }
                }}
                placeholder={
                  draft
                    ? 'Add or change something, e.g. "make it 4pm and add the payment terms to the agenda"'
                    : `e.g. Meeting with ${sample} tomorrow at 3pm to review his rental contract. He is worried about the renewal notice.`
                }
                className={`${input} resize-y`}
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {!draft ? (
                  <button type="button" onClick={() => setDraft(blank())} className="cursor-pointer text-xs font-semibold text-slate-500 underline hover:text-slate-800">
                    Fill it in myself
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={!text.trim() || Boolean(busy)}
                  className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  <Send size={14} /> {draft ? 'Update with AI' : 'Prepare meeting'}
                </button>
              </div>
            </form>
          </section>

          {error && <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">{error}</p>}

          {draft && (
            <section className="soft-card p-5">
              <h2 className="flex items-center gap-2 font-bold text-slate-900">
                <Video size={17} className="text-[#00a884]" /> Check the meeting details
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className={`${label} sm:col-span-2`}>
                  Client
                  <select className={input} value={chosen ? chosen.id : ''} onChange={(e) => pickClient(e.target.value)}>
                    <option value="">{draft.convId && !chosen ? draft.clientName : 'New client'}</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.clientName || 'Unnamed'} · +{c.clientPhone}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={label}>
                  Client name
                  <input className={input} dir="auto" value={draft.clientName} maxLength={80} onChange={(e) => set({ clientName: e.target.value })} />
                </label>
                <label className={label}>
                  WhatsApp number
                  <input
                    className={input}
                    inputMode="tel"
                    placeholder="+971 50 000 0000"
                    value={draft.clientPhone}
                    onChange={(e) => set({ clientPhone: e.target.value, convId: '' })}
                  />
                </label>
                <label className={label}>
                  Date and time (UAE)
                  <input type="datetime-local" className={input} value={draft.start} onChange={(e) => set({ start: e.target.value })} />
                </label>
                <label className={label}>
                  Length
                  <select className={input} value={draft.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })}>
                    {[...new Set([15, 30, 45, 60, 90, 120, draft.minutes])]
                      .sort((a, b) => a - b)
                      .map((m) => (
                        <option key={m} value={m}>
                          {m} min
                        </option>
                      ))}
                  </select>
                </label>
                {staff.length > 0 && (
                  <label className={label}>
                    Team member
                    <select className={input} value={draft.staffId} onChange={(e) => set({ staffId: e.target.value })}>
                      <option value="">Choose automatically</option>
                      {staff.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.staffName}
                          {r.staffRole ? ` · ${r.staffRole}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className={label}>
                  Client's language
                  <select className={input} value={draft.lang} onChange={(e) => set({ lang: e.target.value === 'AR' ? 'AR' : 'EN' })}>
                    <option value="EN">English</option>
                    <option value="AR">العربية</option>
                  </select>
                </label>
                <label className={`${label} sm:col-span-2`}>
                  Meeting title
                  <input className={input} dir="auto" value={draft.title} maxLength={150} onChange={(e) => set({ title: e.target.value })} />
                </label>
                <label className={`${label} sm:col-span-2`}>
                  Agenda
                  <textarea className={input} dir="auto" rows={3} value={draft.agenda} maxLength={2000} onChange={(e) => set({ agenda: e.target.value })} />
                  <span className="mt-1 block font-normal text-slate-400">Saved with the Zoom meeting.</span>
                </label>
                <label className={`${label} sm:col-span-2`}>
                  About the client
                  <textarea className={input} dir="auto" rows={2} value={draft.notes} maxLength={2000} onChange={(e) => set({ notes: e.target.value })} />
                  <span className="mt-1 block font-normal text-slate-400">
                    {withAi ? 'Only your team and the AI receptionist see this.' : 'Only your team sees this.'}
                  </span>
                </label>
              </div>

              {clash && (
                <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  This client already has a meeting on {uaeTime(clash)}. Creating a new one replaces it on this list.
                </p>
              )}

              <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-lg bg-[#e7f8f3] p-3 text-sm text-[#075e54]">
                <input
                  type="checkbox"
                  className="mt-1 accent-[#008069]"
                  checked={withAi}
                  disabled={!recallOn}
                  onChange={(e) => setAiChoice(e.target.checked)}
                />
                <span>
                  <strong>AI receptionist joins and speaks to the client</strong>
                  <span className="block text-xs">
                    {recallOn
                      ? 'The client enters without a waiting room. The AI greets them and saves the transcript and notes here.'
                      : 'Connect Recall.ai on the Connections page to use this.'}
                  </span>
                </span>
              </label>

              <label className="mt-2 flex cursor-pointer items-start gap-2 rounded-lg bg-[#e7f8f3] p-3 text-sm text-[#075e54]">
                <input
                  type="checkbox"
                  className="mt-1 accent-[#008069]"
                  checked={sendWhatsApp && Boolean(draft.clientPhone.trim())}
                  disabled={!draft.clientPhone.trim()}
                  onChange={(e) => setSendWhatsApp(e.target.checked)}
                />
                <span>
                  <strong>Send the Zoom link to the client on WhatsApp</strong>
                  <span className="block text-xs">
                    {draft.clientPhone.trim()
                      ? withAi
                        ? 'The client is told our AI assistant will welcome them.'
                        : 'The client is told the meeting is with our team.'
                      : 'Add a WhatsApp number to send the link.'}
                  </span>
                </span>
              </label>

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={reset} disabled={Boolean(busy)} className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                  Start over
                </button>
                <button
                  type="button"
                  onClick={create}
                  disabled={Boolean(busy) || zoomOff || !draft.clientName.trim() || !draft.start}
                  className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  {busy === 'create' ? <Loader2 size={14} className="animate-spin" /> : <Video size={14} />} Create Zoom meeting
                </button>
              </div>
            </section>
          )}
        </div>

        <div className="space-y-6">
          <section className="soft-card overflow-hidden">
            <h2 className="border-b border-slate-100 px-5 py-4 font-bold text-slate-900">Upcoming meetings</h2>
            {meetings === null ? (
              <p className="px-5 py-6 text-sm text-slate-400">Loading…</p>
            ) : upcoming.length ? (
              <ul className="divide-y divide-slate-100">{upcoming.map(card)}</ul>
            ) : (
              <p className="px-5 py-6 text-sm text-slate-500">No upcoming meetings.</p>
            )}
          </section>
          {past.length > 0 && (
            <section className="soft-card overflow-hidden">
              <h2 className="border-b border-slate-100 px-5 py-4 font-bold text-slate-900">Past 7 days</h2>
              <ul className="divide-y divide-slate-100">{past.map(card)}</ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
