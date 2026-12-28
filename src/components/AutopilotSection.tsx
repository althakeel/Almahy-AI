import React, { useEffect, useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Copy,
  FlaskConical,
  Loader2,
  Plug,
  Power,
  RotateCcw,
  Send,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import type { AssistantSettings, TrainingStore } from '../training/store';
import type { ServerSync } from '../autopilot/useServerSync';
import type { ActivityEntry, CheckResult, Conversation } from '../autopilot/types';
import { autopilotApi } from '../autopilot/client';
import { useLive, useLiveChat, useLiveRefresh } from '../autopilot/live';
import { Thread, StatusBadge, timeAgo } from './InboxSection';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition ${checked ? 'bg-indigo-700' : 'bg-slate-300'}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`}
      />
    </button>
  );
}

function Row({
  title,
  desc,
  checked,
  onChange,
  warn,
}: {
  title: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  warn?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-3.5 last:border-0">
      <div>
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{desc}</p>
        {warn && checked && <p className="mt-1.5 text-xs font-medium text-amber-700">{warn}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

function Card({ icon: Icon, title, children, action }: { icon: typeof Plug; title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="soft-card p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Icon size={16} className="text-indigo-700" /> {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Check({ ok, label, detail }: { ok: boolean; label: string; detail?: string }) {
  return (
    <li className="flex items-start gap-2.5 py-1.5 text-sm">
      {ok ? (
        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
      ) : (
        <CircleDashed size={16} className="mt-0.5 shrink-0 text-slate-400" />
      )}
      <span>
        <span className={ok ? 'text-slate-800' : 'text-slate-500'}>{label}</span>
        {detail && <span className="block text-xs text-slate-400">{detail}</span>}
      </span>
    </li>
  );
}

const SIM_SUGGESTIONS = [
  'Hi, how do I pay my invoice?',
  'invoice engane pay cheyyum?',
  'كيف ادفع الفاتورة؟',
  'I would like to book a consultation',
  'I want a refund, I am not happy with the service',
];

export function AutopilotSection({ store, sync }: { store: TrainingStore; sync: ServerSync }) {
  const s = store.data.settings;
  const set = (patch: Partial<AssistantSettings>) => store.updateSettings(patch);
  const status = sync.status;

  const [checks, setChecks] = useState<CheckResult[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [simText, setSimText] = useState('');
  const [simRoute, setSimRoute] = useState('');
  const [simConv, setSimConv] = useState<Conversation | null>(null);
  const [simBusy, setSimBusy] = useState(false);
  const [simError, setSimError] = useState('');
  const [copied, setCopied] = useState(false);

  const [simId, setSimId] = useState('');
  useLiveChat(simConv?.id || simId);
  useLive((e) => {
    if (e.type === 'conversation' && e.conversation && e.id === (simConv?.id || simId)) setSimConv(e.conversation);
    if (e.type === 'conversations' && simBusy && !simConv && !simId) {
      const test = e.conversations.find((c) => c.test && c.clientPhone === '971500000000');
      if (test) setSimId(test.id);
    }
  });
  const liveOn = useLiveRefresh(['activity'], () => void autopilotApi.activity().then(setActivity).catch(() => undefined));

  useEffect(() => {
    const load = () => autopilotApi.activity().then(setActivity).catch(() => undefined);
    load();
    if (liveOn) return;
    const t = setInterval(load, 10_000);
    return () => clearInterval(t);
  }, [liveOn]);

  const runCheck = async () => {
    setChecking(true);
    try {
      setChecks(await autopilotApi.check());
    } catch (e) {
      setChecks([{ name: 'Server', ok: false, detail: (e as Error).message }]);
    } finally {
      setChecking(false);
    }
  };

  const simulate = async (text = simText) => {
    if (!text.trim()) return;
    setSimBusy(true);
    setSimError('');
    try {
      // Let the latest settings reach the server before the test message.
      if (sync.state === 'saving') await new Promise((r) => setTimeout(r, 1500));
      setSimConv(await autopilotApi.simulate(text, simRoute || undefined));
      setSimText('');
    } catch (e) {
      setSimError((e as Error).message);
    } finally {
      setSimBusy(false);
    }
  };

  const resetSim = async () => {
    if (simConv) await autopilotApi.remove(simConv.id).catch(() => undefined);
    setSimId('');
    setSimConv(null);
  };

  const toggleDay = (d: number) =>
    set({
      bookingDays: s.bookingDays.includes(d) ? s.bookingDays.filter((x) => x !== d) : [...s.bookingDays, d].sort(),
    });

  const lines = store.data.whatsappRoutes.filter((r) => r.enabled);
  const linesWithId = lines.filter((r) => r.phoneNumberId);
  const syncLabel =
    sync.state === 'saved'
      ? `Published to server (version ${sync.version}${sync.savedAt ? `, ${timeAgo(sync.savedAt)}` : ''})`
      : sync.state === 'saving'
      ? 'Publishing changes…'
      : sync.state === 'connecting'
      ? 'Connecting to server…'
      : `Not published: ${sync.error || 'server unreachable'}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Autopilot</h1>
        <p className="mt-1 text-sm text-slate-500">
          The assistant answers WhatsApp clients on its own, around the clock, books meetings into lawyers' calendars and alerts the right person when needed.
        </p>
      </div>

      {/* Master switch */}
      <section className="grad-card rounded-xl p-6">
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className={`grid h-12 w-12 place-items-center rounded-lg ${s.autopilotEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'}`}>
              <Power size={22} />
            </span>
            <div>
              <p className="text-lg font-bold">
                Autopilot is {s.autopilotEnabled ? 'on' : 'paused'}
              </p>
              <p className="text-sm text-slate-300">
                {s.autopilotEnabled
                  ? 'Clients get an answer within seconds, day and night.'
                  : 'Messages are collected in the Inbox and staff are notified; nothing is sent automatically.'}
              </p>
            </div>
          </div>
          <button
            onClick={() => set({ autopilotEnabled: !s.autopilotEnabled })}
            className={`cursor-pointer rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
              s.autopilotEnabled ? 'bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/15' : 'bg-[#25d366] text-white hover:bg-[#1fb855]'
            }`}
          >
            {s.autopilotEnabled ? 'Pause autopilot' : 'Turn autopilot on'}
          </button>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Active today', status?.counts.today],
            ['Handled by AI', status?.counts.aiHandled],
            ['Need attention', status?.counts.needsStaff],
            ['Meetings booked', status?.counts.booked],
          ].map(([label, v]) => (
            <div key={label as string} className="rounded-lg bg-white/5 px-4 py-3 ring-1 ring-white/10">
              <p className="text-2xl font-bold">{v ?? '–'}</p>
              <p className="text-xs text-slate-300">{label}</p>
            </div>
          ))}
        </div>
        <p className="relative mt-4 text-xs text-slate-400">{syncLabel}</p>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Card icon={SlidersHorizontal} title="How the assistant behaves">
            <Row
              title="Answer every question automatically"
              desc="The AI researches your training and documents and replies on its own. When off, it only sends answers you taught word for word."
              checked={s.autoReplyMode === 'all'}
              onChange={(v) => set({ autoReplyMode: v ? 'all' : 'taught' })}
            />
            <Row
              title="Answer sensitive topics too"
              desc="Legal advice, complaints, refunds and urgent matters get a careful AI reply instead of a hand-over message. The lawyer is always alerted."
              checked={s.aiHandlesSensitive}
              onChange={(v) => set({ aiHandlesSensitive: v })}
              warn="No lawyer checks these replies before they are sent. Review them in the Inbox regularly."
            />
            <Row
              title="Book meetings automatically"
              desc="Offers three free times from the lawyer's Google Calendar, creates the Zoom meeting and the calendar event when the client picks one."
              checked={s.autoBook}
              onChange={(v) => set({ autoBook: v })}
            />
            <Row
              title="AI receptionist joins Zoom calls"
              desc="The client enters the call straight away and an AI voice greets them, collects the case details and answers general questions. After the call, the transcript and notes are saved on the Meetings page. Needs Recall.ai on the Connections page."
              checked={s.zoomVoiceAgent}
              onChange={(v) => set({ zoomVoiceAgent: v })}
            />
            <Row
              title="Lawyer accepts each call first"
              desc={`Before the Zoom link is sent, the AI asks the client what the case is about, picks the lawyer by their case keywords, and asks them on WhatsApp to reply YES. If the lawyer says no or does not answer in time, ${
                s.zoomVoiceAgent ? 'the AI receptionist takes the call.' : 'the client is told our team will contact them.'
              }`}
              checked={s.lawyerApproval}
              onChange={(v) => set({ lawyerApproval: v })}
            />
            {s.lawyerApproval && (
              <div className="flex items-center justify-between gap-4 pt-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Wait for the lawyer</p>
                  <p className="mt-0.5 text-xs text-slate-500">After this, {s.zoomVoiceAgent ? 'the AI receptionist takes the call.' : 'the client is told our team will contact them.'}</p>
                </div>
                <select
                  value={s.approvalWaitMin}
                  onChange={(e) => set({ approvalWaitMin: Number(e.target.value) })}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                >
                  {[2, 3, 5, 10, 15, 30].map((n) => (
                    <option key={n} value={n}>
                      {n} min
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Row
              title="Learn from staff replies"
              desc="When staff answer in the Inbox, general answers are saved to the training. Replies with names, dates, amounts or numbers are never saved."
              checked={s.autoLearn}
              onChange={(v) => set({ autoLearn: v })}
            />
            <Row
              title="Alert the lawyer on WhatsApp"
              desc="Sends the responsible staff member a WhatsApp message for hand-overs, new bookings and messages the AI could not answer."
              checked={s.notifyStaff}
              onChange={(v) => set({ notifyStaff: v })}
            />
            <div className="flex items-center justify-between gap-4 pt-3.5">
              <div>
                <p className="text-sm font-semibold text-slate-900">Natural reply delay</p>
                <p className="mt-0.5 text-xs text-slate-500">None sends the answer as soon as it is ready.</p>
              </div>
              <select
                value={s.replyDelaySec}
                onChange={(e) => set({ replyDelaySec: Number(e.target.value) })}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
              >
                {[0, 2, 4, 8, 15].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'None' : `About ${n} s`}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          <Card icon={CalendarClock} title="Booking hours (UAE time)">
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d, i) => (
                <button
                  key={d}
                  onClick={() => toggleDay(i)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                    s.bookingDays.includes(i) ? 'bg-indigo-700 text-white ring-indigo-700' : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="text-xs font-semibold text-slate-600">
                From
                <input type="time" value={s.bookingStart} onChange={(e) => set({ bookingStart: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Until
                <input type="time" value={s.bookingEnd} onChange={(e) => set({ bookingEnd: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Meeting length
                <select value={s.slotMinutes} onChange={(e) => set({ slotMinutes: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-normal">
                  {[30, 45, 60, 90].map((m) => (
                    <option key={m} value={m}>{m} min</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Look ahead
                <select value={s.bookingDaysAhead} onChange={(e) => set({ bookingDaysAhead: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-normal">
                  {[3, 5, 7, 14, 21].map((d) => (
                    <option key={d} value={d}>{d} days</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Times already busy in the lawyer's calendar are skipped, and nothing is offered less than 2 hours ahead.
            </p>
          </Card>

          <Card
            icon={FlaskConical}
            title="Try it like a client"
            action={
              simConv && (
                <button onClick={resetSim} className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800">
                  <RotateCcw size={12} /> New test chat
                </button>
              )
            }
          >
            <p className="mb-3 text-xs text-slate-500">
              Runs the real autopilot on the server. Nothing is sent on WhatsApp and test bookings create nothing.
            </p>
            {lines.length > 1 && (
              <select value={simRoute} onChange={(e) => setSimRoute(e.target.value)} className="mb-3 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm">
                <option value="">Route by what the client writes</option>
                {lines.map((r) => (
                  <option key={r.id} value={r.id}>Write to: {r.label}</option>
                ))}
              </select>
            )}
            {simConv && (
              <div className="mb-3 overflow-hidden rounded-lg ring-1 ring-slate-200">
                <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
                  <span>{lines.some((r) => r.staffName === simConv.staffName) ? `${simConv.lineLabel} · ${simConv.staffName}` : 'Test chat'}</span>
                  <StatusBadge status={simConv.status} />
                </div>
                <Thread messages={simConv.messages} className="max-h-[360px]" />
              </div>
            )}
            <div className="flex gap-2">
              <input
                dir="auto"
                value={simText}
                onChange={(e) => setSimText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && simulate()}
                placeholder="Type as a client would, in any language"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
              <button onClick={() => simulate()} disabled={simBusy || !simText.trim()} className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 text-sm font-semibold">
                {simBusy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </button>
            </div>
            {!simConv && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {SIM_SUGGESTIONS.map((t) => (
                  <button key={t} dir="auto" onClick={() => simulate(t)} disabled={simBusy} className="cursor-pointer rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200">
                    {t}
                  </button>
                ))}
              </div>
            )}
            {simConv?.pendingSlots?.length ? (
              <p className="mt-2 text-xs text-slate-500">Reply with 1, 2 or 3 to book one of the offered times.</p>
            ) : null}
            {simError && <p className="mt-2 text-xs font-medium text-rose-600">{simError}</p>}
          </Card>
        </div>

        <div className="space-y-6">
          <Card
            icon={Plug}
            title="Connections"
            action={
              <button onClick={runCheck} disabled={checking} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                {checking ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />} Run live check
              </button>
            }
          >
            {!status ? (
              <p className="text-sm text-slate-500">Server status unavailable. {sync.error}</p>
            ) : (
              <ul>
                <Check
                  ok={!!status.ai.provider}
                  label={status.ai.provider ? `AI writing replies (${status.ai.provider})` : 'AI provider key'}
                  detail={status.ai.provider ? undefined : 'Add OPENAI_API_KEY, GEMINI_API_KEY or RELEVANCE_API_KEY on the server. Without it only taught answers are sent.'}
                />
                <Check ok={status.whatsapp.token} label="WhatsApp access token" detail={status.whatsapp.token ? undefined : 'WHATSAPP_TOKEN (permanent System User token from Meta Business).'} />
                <Check ok={status.whatsapp.appSecret && status.whatsapp.verifyToken} label="Webhook security" detail={status.whatsapp.appSecret && status.whatsapp.verifyToken ? undefined : 'WHATSAPP_APP_SECRET and WHATSAPP_VERIFY_TOKEN.'} />
                <Check
                  ok={linesWithId.length > 0}
                  label={`WhatsApp lines linked: ${linesWithId.length} of ${lines.length}`}
                  detail={linesWithId.length < lines.length ? 'Add each line\'s Phone number ID in Train AI → WhatsApp lines.' : undefined}
                />
                <Check ok={status.whatsapp.staffTemplate} label="Staff alert template" detail={status.whatsapp.staffTemplate ? undefined : 'Optional but recommended: without WHATSAPP_STAFF_TEMPLATE, alerts only reach staff who wrote to the line in the last 24 hours.'} />
                <Check ok={status.google} label="Google Calendar" detail={status.google ? undefined : 'GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY and a calendar ID.'} />
                <Check ok={status.zoom} label="Zoom meetings" detail={status.zoom ? undefined : 'ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET (Server-to-Server OAuth app).'} />
              </ul>
            )}
            {status && (
              <div className="mt-4 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
                <p className="text-xs font-semibold text-slate-600">Webhook URL for Meta (WhatsApp → Configuration)</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate text-xs text-slate-800">{status.webhookUrl}</code>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(status.webhookUrl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-700"
                  >
                    <Copy size={12} /> {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                {!status.publicUrl && (
                  <p className="mt-1.5 text-[11px] text-slate-500">Set PUBLIC_URL on the server to your HTTPS address so this is always correct.</p>
                )}
              </div>
            )}
            {checks && (
              <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
                {checks.map((c) => (
                  <li key={c.name} className="flex items-start gap-2 text-xs">
                    {c.ok ? <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /> : <XCircle size={14} className="mt-0.5 shrink-0 text-rose-500" />}
                    <span>
                      <span className="font-semibold text-slate-800">{c.name}:</span> <span className="text-slate-600">{c.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card icon={Activity} title="Activity">
            {activity.length === 0 ? (
              <p className="text-sm text-slate-500">Nothing yet. Events appear here as clients write and meetings are booked.</p>
            ) : (
              <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {activity.map((a) => (
                  <li key={a.id} className="flex gap-2.5 text-xs">
                    <span
                      className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                        a.level === 'error' ? 'bg-rose-500' : a.level === 'warning' ? 'bg-amber-500' : a.level === 'success' ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                    <span className="flex-1 text-slate-700">{a.text}</span>
                    <span className="shrink-0 text-slate-400">{timeAgo(a.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card icon={CheckCircle2} title="Going live">
            <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed text-slate-600">
              <li>Deploy this dashboard to your cloud host (Docker image included) with HTTPS, and set the variables listed in <code>.env.example</code>.</li>
              <li>In Meta for Developers → WhatsApp → Configuration, paste the webhook URL above, enter your verify token and subscribe to <strong>messages</strong>.</li>
              <li>In Train AI → WhatsApp lines, add each line's Phone number ID, the lawyer's WhatsApp number and calendar ID.</li>
              <li>Share each lawyer's Google Calendar with the service account email ("Make changes to events").</li>
              <li>Run the live check above, send a test message from your own phone, then leave the autopilot on.</li>
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
