import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  ClipboardCheck,
  Workflow,
  Network,
  Plug,
  ScrollText,
  ChevronRight,
  ChevronDown,
  Inbox,
  Bot,
  Video,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_INTEGRATIONS,
} from './data/almahyData';
import {
  ApprovalItem,
  AuditEntry,
  IntegrationConfig,
  NavOpts,
  NavPage,
} from './types';
import { InboxSection } from './components/InboxSection';
import { MeetingsSection } from './components/MeetingsSection';
import { ClientsSection } from './components/ClientsSection';
import { AutopilotSection } from './components/AutopilotSection';
import { useServerSync } from './autopilot/useServerSync';
import { OverviewSection } from './components/OverviewSection';
import { ApprovalsSection } from './components/ApprovalsSection';
import { WorkflowsSection } from './components/WorkflowsSection';
import { TrainingSection, TrainTab } from './components/TrainingSection';
import { ArchitectureSection } from './components/ArchitectureSection';
import { ConnectionsSection } from './components/ConnectionsSection';
import { AuditLogSection } from './components/AuditLogSection';
import { useTrainingStore } from './training/store';

const NAV_GROUPS: { label: string; ids: NavPage[]; collapsible?: boolean }[] = [
  { label: 'Daily work', ids: ['overview', 'inbox', 'meetings', 'clients'] },
  { label: 'Set up', ids: ['training', 'autopilot', 'integrations'] },
  { label: 'More', ids: ['approvals', 'audit', 'workflows', 'architecture'], collapsible: true },
];

const NAV: { id: NavPage; label: string; sub: string; icon: LucideIcon; hint: string }[] = [
  {
    id: 'overview',
    label: 'Home',
    sub: 'Today at a glance',
    icon: LayoutDashboard,
    hint: 'What needs you today, and whether everything is connected',
  },
  {
    id: 'inbox',
    label: 'WhatsApp chats',
    sub: 'Read and reply to clients',
    icon: Inbox,
    hint: 'Live WhatsApp conversations answered by the AI; take over at any time',
  },
  {
    id: 'meetings',
    label: 'Zoom meetings',
    sub: 'Create one with the AI',
    icon: Video,
    hint: 'Tell the AI about a client and it prepares a Zoom meeting with your team',
  },
  {
    id: 'clients',
    label: 'Client records',
    sub: 'Confidential client list',
    icon: Users,
    hint: 'Existing clients the AI can verify before discussing their records',
  },
  {
    id: 'training',
    label: 'Teach the AI',
    sub: 'Answers it gives clients',
    icon: GraduationCap,
    hint: 'Teach the AI your answers, test it, and export its training',
  },
  {
    id: 'autopilot',
    label: 'Auto-reply settings',
    sub: 'On/off, hours, test chat',
    icon: Bot,
    hint: 'Switch automatic replies on or off, booking hours, connections and a live test',
  },
  {
    id: 'integrations',
    label: 'Connections',
    sub: 'WhatsApp, Zoom, Google',
    icon: Plug,
    hint: 'Links to WhatsApp, Zoom, Google and Relevance AI (set up by IT)',
  },
  {
    id: 'approvals',
    label: 'Approvals',
    sub: 'Drafts for a lawyer',
    icon: ClipboardCheck,
    hint: 'Drafts waiting for a lawyer to approve, edit or reject before anything is sent',
  },
  {
    id: 'audit',
    label: 'Audit log',
    sub: 'Every action recorded',
    icon: ScrollText,
    hint: 'Record of every action the AI and staff took',
  },
  {
    id: 'workflows',
    label: 'Workflows',
    sub: 'How requests flow',
    icon: Workflow,
    hint: 'Diagrams of how a client request moves through the AI and the lawyers',
  },
  {
    id: 'architecture',
    label: 'Architecture',
    sub: 'The AI modules',
    icon: Network,
    hint: 'The seven AI modules and how they connect',
  },
];

const PAGE_IDS = NAV.map((n) => n.id);
const pageFromHash = (): NavPage => {
  const id = window.location.hash.replace(/^#\/?/, '') as NavPage;
  return PAGE_IDS.includes(id) ? id : 'overview';
};
const MORE_KEY = 'almahy.nav.more.open.v1';

export default function App() {
  // The page lives in the address (#inbox), so refresh keeps it and Back returns to the previous page.
  const [page, setPage] = useState<NavPage>(pageFromHash);
  const [trainTab, setTrainTab] = useState<TrainTab>('teach');
  const [inboxFilter, setInboxFilter] = useState<NonNullable<NavOpts['inboxFilter']>>('all');
  const [moreOpen, setMoreOpen] = useState(() => localStorage.getItem(MORE_KEY) === '1');

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const [approvals, setApprovals] = useState<ApprovalItem[]>(INITIAL_APPROVALS);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>(INITIAL_AUDIT_LOGS);
  const training = useTrainingStore();
  const sync = useServerSync(training);
  const live = sync.status;

  const pendingCount = approvals.filter((a) => a.status === 'pending').length;
  const newCorrections = training.data.corrections.filter((c) => c.status === 'new').length;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page, trainTab]);

  const appendAudit = (
    actor: string,
    caseRef: string,
    action: string,
    target: string,
    outcome: AuditEntry['outcome'] = 'Approved'
  ) => {
    const time = new Date().toTimeString().slice(0, 8);
    setAuditLogs((prev) => [
      {
        id: `EVT-${Math.floor(1000 + Math.random() * 9000)}`,
        time,
        actor,
        caseRef,
        action,
        target,
        outcome,
      },
      ...prev,
    ]);
  };

  const handleNavigate = (next: NavPage, opts?: NavOpts) => {
    setPage(next);
    if (window.location.hash !== `#${next}`) window.location.hash = next;
    if (opts?.trainingTab) setTrainTab(opts.trainingTab);
    if (next === 'inbox') setInboxFilter(opts?.inboxFilter ?? 'all');
  };

  const handleApprovalDecision = (
    id: string,
    decision: 'approved' | 'rejected',
    editedDraft?: string
  ) => {
    const item = approvals.find((a) => a.id === id);
    if (!item) return;

    const edited =
      decision === 'approved' &&
      editedDraft !== undefined &&
      editedDraft.trim() !== item.draftContent.trim();

    setApprovals((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status: decision, draftContent: editedDraft ?? a.draftContent }
          : a
      )
    );

    if (edited && editedDraft) {
      training.addCorrection({
        context: `${item.clientName}: ${item.summary}`,
        aiDraft: item.draftContent,
        humanFinal: editedDraft.trim(),
        lang: /[\u0600-\u06FF]/.test(editedDraft) ? 'AR' : 'EN',
      });
    }

    appendAudit(
      item.owner,
      item.caseRef,
      decision === 'approved'
        ? `Approved & executed: ${item.proposedAction}${edited ? ' (edited, sent to AI training)' : ''}`
        : 'Rejected & held draft',
      item.id,
      decision === 'approved' ? 'Approved' : 'Blocked'
    );
  };

  const isLive = (id: IntegrationConfig['id']): boolean => {
    if (!live) return false;
    if (id === 'relevance' || id === 'phone') return live.ai.relevance;
    if (id === 'whatsapp')
      return live.whatsapp.greenApi || live.relevanceAgent || (live.whatsapp.token && live.whatsapp.appSecret && live.whatsapp.verifyToken);
    if (id === 'zoom') return live.zoom;
    if (id === 'calendar') return live.google;
    if (id === 'sheets') return live.sheet;
    return false;
  };
  const integrations: IntegrationConfig[] = INITIAL_INTEGRATIONS.map((i) => ({
    ...i,
    status: isLive(i.id) ? 'connected' : 'disconnected',
  }));

  const badgeFor = (id: NavPage) =>
    id === 'approvals'
      ? pendingCount
      : id === 'training'
      ? newCorrections
      : id === 'inbox'
      ? live?.counts.needsStaff ?? 0
      : 0;

  const autopilotOn = training.data.settings.autopilotEnabled;
  const pill = !live
    ? { text: 'Server offline', cls: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500' }
    : !autopilotOn
    ? { text: 'Autopilot paused', cls: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' }
    : live.whatsapp.greenApi
    ? { text: 'Instant auto-reply live', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500 animate-pulse' }
    : live.relevanceAgent
    ? { text: 'Auto-reply live via Relevance AI', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500 animate-pulse' }
    : live.whatsapp.token
    ? { text: 'Autopilot live', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500 animate-pulse' }
    : { text: 'Autopilot on · WhatsApp not connected', cls: 'bg-slate-50 text-slate-600 ring-slate-200', dot: 'bg-slate-400' };

  const currentLabel = NAV.find((n) => n.id === page)?.label ?? '';

  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar */}
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <button
          onClick={() => handleNavigate('overview')}
          className="flex cursor-pointer items-center gap-3 border-slate-100 px-5 pb-3 pt-5 text-left lg:border-b lg:pb-5"
          aria-label="Almahy AI home"
        >
          <span className="brand-mark">A</span>
          <span className="leading-none">
            <span className="block text-[15px] font-extrabold tracking-[0.12em] text-slate-900">ALMAHY</span>
            <span className="mt-1 block text-[10px] font-semibold tracking-[0.12em] text-[#008069]">
              LEGAL SERVICES · AI
            </span>
          </span>
        </button>

        <nav
          aria-label="Main"
          className="pill-nav flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:gap-0 lg:overflow-y-auto lg:px-3 lg:pb-0 lg:pt-3"
        >
          {NAV_GROUPS.map((g) => {
            const open = !g.collapsible || moreOpen || g.ids.includes(page);
            return (
              <div key={g.label} className="contents lg:mb-3 lg:block">
                {g.collapsible ? (
                  <button
                    onClick={() =>
                      setMoreOpen((v) => {
                        localStorage.setItem(MORE_KEY, v ? '0' : '1');
                        return !v;
                      })
                    }
                    aria-expanded={open}
                    className="hidden w-full cursor-pointer items-center justify-between px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 hover:text-slate-700 lg:flex"
                  >
                    {g.label}
                    <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} />
                  </button>
                ) : (
                  <p className="hidden px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 lg:block">
                    {g.label}
                  </p>
                )}
                {g.ids.map((id) => {
                  const n = NAV.find((x) => x.id === id)!;
                  const active = page === n.id;
                  const badge = badgeFor(n.id);
                  const Icon = n.icon;
                  return (
                    <button
                      key={n.id}
                      onClick={() => handleNavigate(n.id)}
                      title={n.hint}
                      aria-current={active ? 'page' : undefined}
                      className={`${open ? 'inline-flex lg:flex' : 'inline-flex lg:hidden'} w-auto shrink-0 cursor-pointer items-center gap-3 whitespace-nowrap rounded-lg px-3 text-[13.5px] font-medium transition lg:w-full ${
                        g.collapsible ? 'py-1.5' : 'py-2 lg:py-2.5'
                      } ${
                        active
                          ? 'bg-[#e7f8f3] font-semibold text-[#075e54] lg:shadow-[inset_3px_0_0_#00a884]'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-[#00a884]' : 'text-slate-400'}`} />
                      <span className="flex-1 text-left leading-tight">
                        {n.label}
                        {!g.collapsible && (
                          <span className={`hidden text-[11px] font-normal lg:block ${active ? 'text-[#008069]' : 'text-slate-400'}`}>
                            {n.sub}
                          </span>
                        )}
                      </span>
                      {badge > 0 && (
                        <span
                          title={n.id === 'inbox' ? 'Chats that need a reply from you' : undefined}
                          className="grid h-5 min-w-5 place-items-center rounded-full bg-[#25d366] px-1.5 text-[11px] font-bold text-white"
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="hidden border-t border-slate-100 px-5 py-4 text-[11px] leading-relaxed text-slate-400 lg:block">
          {sync.state === 'saved'
            ? 'Training published to the server.'
            : sync.state === 'saving'
            ? 'Publishing training…'
            : sync.state === 'connecting'
            ? 'Connecting to the server…'
            : 'Server unreachable: changes are kept in this browser and published when it is back.'}
        </div>
      </aside>

      {/* Main column */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-slate-500">Almahy AI</span>
            <ChevronRight className="h-4 w-4 text-slate-300" />
            <span className="font-bold text-slate-900">{currentLabel}</span>
          </div>

          <button
            onClick={() => handleNavigate('autopilot')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold ring-1 ${pill.cls}`}
          >
            <span className={`h-2 w-2 rounded-full ${pill.dot}`} />
            {pill.text}
          </button>
        </header>

        <main
          className={
            page === 'inbox'
              ? 'w-full px-3 py-3 sm:px-5 sm:py-4'
              : 'mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-8 sm:py-8'
          }
        >
          {page === 'overview' && (
            <OverviewSection
              approvals={approvals}
              auditLogs={auditLogs}
              integrations={integrations}
              training={training}
              live={live}
              onNavigate={handleNavigate}
            />
          )}

          {page === 'inbox' && <InboxSection store={training} initialFilter={inboxFilter} />}

          {page === 'meetings' && <MeetingsSection store={training} live={live} onNavigate={handleNavigate} />}

          {page === 'clients' && <ClientsSection />}

          {page === 'autopilot' && <AutopilotSection store={training} sync={sync} />}

          {page === 'training' && (
            <TrainingSection store={training} tab={trainTab} onTabChange={setTrainTab} />
          )}

          {page === 'approvals' && (
            <ApprovalsSection approvals={approvals} onDecision={handleApprovalDecision} />
          )}

          {page === 'workflows' && (
            <WorkflowsSection
              onLogAudit={(actor, caseRef, action, target, outcome) =>
                appendAudit(actor, caseRef, action, target, outcome ?? 'Approved')
              }
            />
          )}

          {page === 'architecture' && <ArchitectureSection />}

          {page === 'integrations' && <ConnectionsSection status={live} store={training} onNavigate={handleNavigate} />}

          {page === 'audit' && <AuditLogSection logs={auditLogs} />}
        </main>

        <footer className={`border-t border-slate-200 px-5 py-5 text-center text-xs text-slate-400 ${page === 'inbox' ? 'hidden' : ''}`}>
          <strong className="font-semibold text-slate-600">Almahy for Legal Services</strong> · Confidential ·
          For authorised staff only
        </footer>
      </div>
    </div>
  );
}
