import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Activity,
  GraduationCap,
  Plug,
  Inbox,
  ClipboardCheck,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  MessagesSquare,
  BellRing,
  Bot,
  CalendarCheck,
  TriangleAlert,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ApprovalItem, AuditEntry, IntegrationConfig, NavOpts, NavPage } from '../types';
import { TrainingStore, computeReadiness } from '../training/store';
import type { ActivityEntry, AutopilotStatus, ConversationSummary } from '../autopilot/types';
import { autopilotApi } from '../autopilot/client';
import { useLive, useLiveRefresh } from '../autopilot/live';
import { Avatar, timeAgo } from './InboxSection';

interface Props {
  approvals: ApprovalItem[];
  auditLogs: AuditEntry[];
  integrations: IntegrationConfig[];
  training: TrainingStore;
  live: AutopilotStatus | null;
  onNavigate: (page: NavPage, opts?: NavOpts) => void;
}

const GUIDE_KEY = 'almahy.overview.guide.hidden.v2';
const POLL_MS = 10_000;

const GUIDE_STEPS: { n: string; title: string; body: string; action: string; page: NavPage; opts?: NavOpts }[] = [
  {
    n: '1',
    title: 'Teach the AI your answers',
    body: 'Add the questions clients really ask, with the answer your lawyers approve, in English and Arabic.',
    action: 'Teach the AI',
    page: 'training',
    opts: { trainingTab: 'teach' },
  },
  {
    n: '2',
    title: 'Test it like a client',
    body: 'Type a message as if you were a client and read the reply before real clients see it.',
    action: 'Try a test chat',
    page: 'training',
    opts: { trainingTab: 'test' },
  },
  {
    n: '3',
    title: 'Watch your WhatsApp chats',
    body: 'The AI answers on its own. Chats that need a lawyer are flagged; reply yourself with one click.',
    action: 'Open chats',
    page: 'inbox',
  },
  {
    n: '4',
    title: 'Check the connections',
    body: 'WhatsApp, Zoom and Google must show "Connected" for replies, meetings and calendars to work.',
    action: 'Open Connections',
    page: 'integrations',
  },
];

const LEVEL_DOT: Record<ActivityEntry['level'], string> = {
  info: 'bg-sky-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-rose-500',
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export const OverviewSection: React.FC<Props> = ({ approvals, integrations, training, live, onNavigate }) => {
  const readiness = useMemo(() => computeReadiness(training.data), [training.data]);
  const pending = approvals.filter((a) => a.status === 'pending');
  const nextStep = readiness.items.find((i) => i.progress < 1);
  const [guideHidden, setGuideHidden] = useState<boolean>(() => localStorage.getItem(GUIDE_KEY) === '1');
  const [chats, setChats] = useState<ConversationSummary[] | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[] | null>(null);

  const liveOn = useLive((e) => {
    if (e.type === 'conversations') setChats(e.conversations);
  });
  useLiveRefresh(['activity'], () => void autopilotApi.activity().then(setActivity).catch(() => undefined));

  useEffect(() => {
    let alive = true;
    const load = () => {
      autopilotApi.conversations().then((c) => alive && setChats(c)).catch(() => undefined);
      autopilotApi.activity().then((a) => alive && setActivity(a)).catch(() => undefined);
    };
    load();
    const t = liveOn ? undefined : setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [liveOn]);

  const toggleGuide = () =>
    setGuideHidden((prev) => {
      localStorage.setItem(GUIDE_KEY, prev ? '0' : '1');
      return !prev;
    });

  const waiting = (chats ?? []).filter((c) => c.status === 'needs_staff' && !c.test);
  const autopilotOn = training.data.settings.autopilotEnabled;

  const checks: { label: string; ok: boolean; okText: string; badText: string; page: NavPage; opts?: NavOpts }[] = live
    ? [
        {
          label: 'Auto-reply',
          ok: autopilotOn,
          okText: 'On',
          badText: 'Paused',
          page: 'autopilot',
        },
        {
          label: 'WhatsApp',
          ok: live.whatsapp.greenApi || live.relevanceAgent || live.whatsapp.token,
          okText: 'Connected',
          badText: 'Not connected',
          page: 'integrations',
          opts: { integrationId: 'whatsapp' },
        },
        {
          label: 'AI replies',
          ok: live.ai.openai || live.ai.gemini || live.ai.relevance,
          okText: 'Ready',
          badText: 'No AI key',
          page: 'integrations',
          opts: { integrationId: 'relevance' },
        },
        {
          label: 'Zoom meetings',
          ok: live.zoom,
          okText: 'Connected',
          badText: 'Not connected',
          page: 'integrations',
          opts: { integrationId: 'zoom' },
        },
        {
          label: 'AI receptionist',
          ok: live.recall && training.data.settings.zoomVoiceAgent,
          okText: 'Joins Zoom calls',
          badText: live.recall ? 'Switched off' : 'Not set up',
          page: 'integrations',
        },
        {
          label: 'Google Calendar',
          ok: live.google,
          okText: 'Connected',
          badText: 'Not connected',
          page: 'integrations',
          opts: { integrationId: 'calendar' },
        },
      ]
    : [];

  const tiles: { label: string; value: number | string; hint: string; icon: LucideIcon; tone: string; alert?: boolean; opts: NavOpts }[] = [
    {
      label: 'Chats today',
      value: live?.counts.today ?? '–',
      hint: 'New WhatsApp conversations',
      icon: MessagesSquare,
      tone: 'bg-emerald-100 text-emerald-700',
      opts: { inboxFilter: 'all' },
    },
    {
      label: 'Need your reply',
      value: live?.counts.needsStaff ?? '–',
      hint: 'The AI handed these to a lawyer',
      icon: BellRing,
      tone: 'bg-amber-100 text-amber-700',
      alert: (live?.counts.needsStaff ?? 0) > 0,
      opts: { inboxFilter: 'needs_staff' },
    },
    {
      label: 'Answered by AI',
      value: live?.counts.aiHandled ?? '–',
      hint: 'Handled without staff',
      icon: Bot,
      tone: 'bg-indigo-100 text-indigo-700',
      opts: { inboxFilter: 'ai' },
    },
    {
      label: 'Meetings booked',
      value: live?.counts.booked ?? '–',
      hint: 'Zoom consultations booked by the AI',
      icon: CalendarCheck,
      tone: 'bg-sky-100 text-sky-700',
      opts: { inboxFilter: 'booked' },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{greeting()}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {waiting.length > 0
              ? `${waiting.length} client chat${waiting.length === 1 ? ' needs' : 's need'} a reply from you. The AI is handling the rest.`
              : 'Nothing is waiting for you. The AI is answering clients on WhatsApp.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onNavigate('inbox', { inboxFilter: waiting.length ? 'needs_staff' : 'all' })}
            className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
          >
            <Inbox className="h-4 w-4" /> {waiting.length ? 'Reply to waiting chats' : 'Open WhatsApp chats'}
          </button>
          <button
            onClick={() => onNavigate('training', { trainingTab: 'test' })}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-indigo-300"
          >
            <MessageCircle className="h-4 w-4" /> Test it like a client
          </button>
        </div>
      </div>

      {/* Is everything working? */}
      {!live ? (
        <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          <TriangleAlert className="h-4 w-4 shrink-0" />
          The dashboard cannot reach its server, so the AI may not be replying. Check that the server is running.
        </p>
      ) : (
        <section className="soft-card flex flex-wrap items-center gap-2 px-4 py-3">
          <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-500">System status</span>
          {checks.map((c) => (
            <button
              key={c.label}
              onClick={() => onNavigate(c.page, c.opts)}
              title={c.ok ? undefined : `Fix: open ${c.page === 'autopilot' ? 'Auto-reply settings' : 'Connections'}`}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 transition ${
                c.ok
                  ? 'bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${c.ok ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {c.label}: {c.ok ? c.okText : c.badText}
            </button>
          ))}
        </section>
      )}

      {/* Today in numbers */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map((k) => (
          <button
            key={k.label}
            onClick={() => onNavigate('inbox', k.opts)}
            className={`soft-card group cursor-pointer p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 ${
              k.alert ? 'ring-2 ring-amber-300' : ''
            }`}
          >
            <div className="flex items-start justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${k.tone}`}>
                <k.icon className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:text-indigo-500" />
            </div>
            <div className="mt-4 text-3xl font-black tracking-tight text-slate-900">{k.value}</div>
            <div className="mt-0.5 text-sm font-semibold text-slate-700">{k.label}</div>
            <div className="mt-1 text-xs text-slate-500">{k.hint}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* Waiting for a reply */}
          <section className="soft-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                <BellRing className="h-4 w-4 text-amber-600" /> Waiting for your reply ({waiting.length})
              </h2>
              <button
                onClick={() => onNavigate('inbox', { inboxFilter: 'needs_staff' })}
                className="cursor-pointer text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                Open chats →
              </button>
            </div>
            {chats === null ? (
              <p className="p-6 text-center text-sm text-slate-400">Loading chats…</p>
            ) : waiting.length === 0 ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" /> All caught up. No client is waiting for you.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {waiting.slice(0, 6).map((c) => {
                  const name = c.clientName || `+${c.clientPhone}`;
                  return (
                    <li key={c.id}>
                      <button
                        onClick={() => onNavigate('inbox', { inboxFilter: 'needs_staff' })}
                        className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left hover:bg-slate-50"
                      >
                        <Avatar name={name} size={38} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-slate-900">{name}</span>
                            <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(c.lastAt)}</span>
                          </div>
                          <p dir="auto" className="truncate text-xs text-slate-500">
                            {c.lastFrom === 'ai' ? 'AI: ' : ''}
                            {c.lastText}
                          </p>
                          {(training.data.whatsappRoutes ?? []).some((r) => r.enabled && r.staffName === c.staffName) && (
                            <p className="mt-0.5 truncate text-[11px] text-slate-400">
                              {c.lineLabel} · {c.staffName}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* What the AI did */}
          <section className="soft-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                <Activity className="h-4 w-4 text-indigo-600" /> What the AI did recently
              </h2>
              <button
                onClick={() => onNavigate('autopilot')}
                className="cursor-pointer text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                Full activity →
              </button>
            </div>
            {activity === null ? (
              <p className="p-6 text-center text-sm text-slate-400">Loading…</p>
            ) : activity.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Nothing yet. Activity appears here as clients write in.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {activity.slice(0, 7).map((a) => (
                  <li key={a.id} className="flex items-start gap-3 px-5 py-2.5 text-[13px]">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${LEVEL_DOT[a.level]}`} />
                    <p dir="auto" className="min-w-0 flex-1 text-slate-700">
                      {a.text}
                    </p>
                    <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(a.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* How to use */}
          <section className="soft-card overflow-hidden">
            <button
              onClick={toggleGuide}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left"
              aria-expanded={!guideHidden}
            >
              <span>
                <span className="block text-base font-black text-slate-900">New here? How this dashboard works</span>
                <span className="block text-xs text-slate-500">Four steps. Hide this once you know your way around.</span>
              </span>
              {guideHidden ? (
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
              ) : (
                <ChevronUp className="h-5 w-5 shrink-0 text-slate-400" />
              )}
            </button>
            {!guideHidden && (
              <ol className="grid grid-cols-1 gap-3 border-t border-slate-200 p-5 sm:grid-cols-2">
                {GUIDE_STEPS.map((s) => (
                  <li key={s.n} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-600 text-xs font-black text-white">
                      {s.n}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-black text-slate-900">{s.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.body}</p>
                      <button
                        onClick={() => onNavigate(s.page, s.opts)}
                        className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        {s.action} <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="space-y-6">
          {/* Training */}
          <section className="grad-card rounded-2xl p-6">
            <div className="relative z-10 flex flex-col">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-white/80">How well the AI is trained</span>
                <span className="text-4xl font-black tracking-tight">{readiness.score}%</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${readiness.score}%` }} />
              </div>
              <ul className="mt-5 space-y-2">
                {readiness.items.slice(0, 6).map((i) => (
                  <li key={i.id}>
                    <button
                      onClick={() => onNavigate('training', { trainingTab: i.tab })}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2 text-left text-sm font-semibold text-white transition hover:bg-white/20"
                    >
                      {i.progress >= 1 ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-200" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-white/60" />
                      )}
                      <span className="flex-1">{i.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => onNavigate('training', { trainingTab: nextStep?.tab ?? 'teach' })}
                className="mt-5 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-black text-indigo-700 transition hover:bg-indigo-50"
              >
                <GraduationCap className="h-4 w-4" />
                {nextStep ? 'Continue teaching' : 'Review answers'}
              </button>
            </div>
          </section>

          {/* Connections */}
          <section className="soft-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                <Plug className="h-4 w-4 text-indigo-600" /> Connections
              </h2>
              <button
                onClick={() => onNavigate('integrations')}
                className="cursor-pointer text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                Manage →
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {integrations.map((cfg) => {
                const isOn = cfg.status === 'connected';
                return (
                  <li key={cfg.id}>
                    <button
                      onClick={() => onNavigate('integrations', { integrationId: cfg.id })}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-left hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">{cfg.name}</div>
                        <div className="truncate text-xs text-slate-500">{cfg.category}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isOn ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {isOn ? 'Connected' : 'Not connected'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Approvals */}
          <button
            onClick={() => onNavigate('approvals')}
            className="soft-card flex w-full cursor-pointer items-center gap-3 p-4 text-left hover:border-indigo-300"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-slate-900">Drafts waiting for approval</span>
              <span className="block text-xs text-slate-500">{pending.length} draft{pending.length === 1 ? '' : 's'} for a lawyer to check</span>
            </span>
            <ArrowRight className="h-4 w-4 text-slate-300" />
          </button>
        </div>
      </div>

      <p className="flex items-center justify-center gap-2 text-center text-xs text-slate-500">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        Arabic and English · For authorised Almahy staff only
      </p>
    </div>
  );
};
