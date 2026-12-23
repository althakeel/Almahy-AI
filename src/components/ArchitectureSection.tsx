import React, { useState } from 'react';
import {
  Shield,
  MessageSquare,
  FileSpreadsheet,
  Video,
  Cpu,
  Briefcase,
  Landmark,
  BarChart3,
  Lock,
  CheckCircle2,
  ArrowDown,
  ArrowUpDown,
} from 'lucide-react';

interface ArchNode {
  id: string;
  title: string;
  subtitle: string;
  layer: string;
  direction: string;
  protocol: string;
  controls: string[];
}

const ARCH_NODES: Record<string, ArchNode> = {
  whatsapp: {
    id: 'whatsapp',
    title: 'WhatsApp Business API',
    subtitle: 'Client enquiries & approved reminders',
    layer: 'Channel Input',
    direction: 'Inbound webhooks -> Gateway | Approved templates <- Gateway',
    protocol: 'Meta Graph API v21.0 + Webhook TLS 1.3',
    controls: [
      'Phone-to-client identity verification before case lookup',
      'Duplicate message suppression via idempotency keys',
      'Outbound dispatch requires signed Gateway approval token',
    ],
  },
  sheets: {
    id: 'sheets',
    title: 'Google Sheets + Drive',
    subtitle: 'Cases, deadlines, tasks & documents',
    layer: 'Workspace Data',
    direction: 'Controlled read/write via Almahy Gateway service account only',
    protocol: 'Google Workspace API (Scoped Service Account)',
    controls: [
      'Row-level case permission filtering per assigned lawyer',
      'No direct agent write credentials to production spreadsheets',
      'Drive document URLs scoped by case reference',
    ],
  },
  zoom: {
    id: 'zoom',
    title: 'Zoom AI Companion',
    subtitle: 'Consented meeting summaries',
    layer: 'Channel Input',
    direction: 'meeting.summary_completed webhook -> Almahy Gateway',
    protocol: 'Zoom Server-to-Server OAuth + HMAC-SHA256 Webhook',
    controls: [
      'Participant consent flag strictly validated before ingestion',
      'Raw recordings stay in Zoom; summary text only is processed',
    ],
  },
  gateway: {
    id: 'gateway',
    title: 'Almahy Gateway',
    subtitle: 'Identity verification · case permissions · audit logs · approval queue',
    layer: 'Security Core',
    direction: 'Zero-trust central broker between Channels, Relevance AI, and Outputs',
    protocol: 'Internal IT API Gateway (RBAC + WORM Audit Storage)',
    controls: [
      'No unrestricted agent access anywhere in the architecture',
      'Human Approval Queue enforced for external messages & record writes',
      'UAE legal confidentiality & cross-client isolation policy',
    ],
  },
  relevance: {
    id: 'relevance',
    title: 'Relevance AI',
    subtitle: 'Agent orchestration and controlled API calls',
    layer: 'AI Orchestration',
    direction: 'Bidirectional (↕) controlled API calls with Almahy Gateway only',
    protocol: 'Relevance AI REST API (Read/Draft Scope)',
    controls: [
      'Receives pre-verified, case-scoped context from Gateway only',
      'Extracts Zoom decisions, owners, and filing deadlines',
      'Drafts Arabic & English client responses for human review',
    ],
  },
  legal: {
    id: 'legal',
    title: 'Legal Operations',
    subtitle: 'Cases, tasks, lawyer KPIs',
    layer: 'Operational Output',
    direction: 'Approved task updates & SLA tracking written from Gateway',
    protocol: 'Structured Sheets Sync + Legal Ops Views',
    controls: [
      'Lawyer approval required before court deadline commits',
      'KPI metrics aggregated without exposing privileged client notes',
    ],
  },
  finance: {
    id: 'finance',
    title: 'Finance',
    subtitle: 'Collections and invoices',
    layer: 'Operational Output',
    direction: 'Balance checks & Finance-approved payment reminders',
    protocol: 'Controlled Finance Sheet / ERP Connector',
    controls: [
      'Finance team approves balances before any WhatsApp reminder',
      'Immutable reconciliation reference per invoice ID',
    ],
  },
  looker: {
    id: 'looker',
    title: 'Looker Studio + GA4',
    subtitle: 'Management and SEO reports',
    layer: 'Reporting Output',
    direction: 'Aggregated KPIs, GA4 & Search Console feeds',
    protocol: 'Looker Studio Connectors + GA4 API',
    controls: [
      'Executive reporting views with zero privileged client PII',
    ],
  },
};

export const ArchitectureSection: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('gateway');
  const active = ARCH_NODES[selectedId];

  const nodeBtn = (id: string) =>
    `rounded-xl border bg-white p-3.5 text-left shadow-xs transition cursor-pointer ${
      selectedId === id
        ? 'border-slate-900 ring-2 ring-slate-200'
        : 'border-slate-200 hover:border-slate-300'
    }`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          System Architecture
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Connected topology through Almahy Gateway. Select any node to inspect protocols and security policies.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Technical Topology Canvas */}
        <div className="xl:col-span-8 canvas-grid rounded-xl border border-slate-200 p-6 shadow-xs">
          <div className="mb-2 text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Input Channels &amp; Workspace Data
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <button onClick={() => setSelectedId('whatsapp')} className={nodeBtn('whatsapp')}>
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 border border-emerald-100">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">WhatsApp Business API</div>
                  <div className="text-[11px] text-slate-500">Client enquiries</div>
                </div>
              </div>
            </button>

            <button onClick={() => setSelectedId('sheets')} className={nodeBtn('sheets')}>
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 border border-indigo-100">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">Google Sheets + Drive</div>
                  <div className="text-[11px] text-slate-500">Cases &amp; documents</div>
                </div>
              </div>
            </button>

            <button onClick={() => setSelectedId('zoom')} className={nodeBtn('zoom')}>
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-blue-50 p-2 text-blue-600 border border-blue-100">
                  <Video className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">Zoom AI Companion</div>
                  <div className="text-[11px] text-slate-500">Meeting summaries</div>
                </div>
              </div>
            </button>
          </div>

          <div className="my-2.5 flex justify-center">
            <ArrowDown className="h-4 w-4 text-slate-400" />
          </div>

          {/* Almahy Gateway */}
          <button
            onClick={() => setSelectedId('gateway')}
            className={`w-full rounded-xl border-2 bg-white p-4 text-left shadow-xs transition cursor-pointer ${
              selectedId === 'gateway'
                ? 'border-slate-900 ring-2 ring-slate-200'
                : 'border-slate-300 hover:border-slate-400'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-[#008069] p-2.5 text-white">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Almahy Gateway</div>
                  <div className="text-xs text-slate-500">
                    Identity verification · case permissions · audit logs · approval queue
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                <Lock className="h-3 w-3" />
                Human Gate Enforced
              </span>
            </div>
          </button>

          <div className="my-2.5 flex items-center justify-center gap-1.5 text-[11px] font-mono text-slate-500">
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>Controlled API Calls</span>
          </div>

          {/* Relevance AI */}
          <button
            onClick={() => setSelectedId('relevance')}
            className={`w-full rounded-xl border bg-white p-4 text-left shadow-xs transition cursor-pointer ${
              selectedId === 'relevance'
                ? 'border-indigo-600 ring-2 ring-indigo-100'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 border border-indigo-100">
                  <Cpu className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Relevance AI</div>
                  <div className="text-xs text-slate-500">
                    Agent orchestration and controlled API calls
                  </div>
                </div>
              </div>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-600">
                Read / Draft Scope Only
              </span>
            </div>
          </button>

          <div className="my-2.5 flex justify-center">
            <ArrowDown className="h-4 w-4 text-slate-400" />
          </div>

          {/* Business Outputs */}
          <div className="mb-2 text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Approved Operational &amp; Reporting Outputs
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <button onClick={() => setSelectedId('legal')} className={nodeBtn('legal')}>
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">Legal Operations</div>
                  <div className="text-[11px] text-slate-500">Cases, tasks, KPIs</div>
                </div>
              </div>
            </button>

            <button onClick={() => setSelectedId('finance')} className={nodeBtn('finance')}>
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
                  <Landmark className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">Finance</div>
                  <div className="text-[11px] text-slate-500">Collections &amp; invoices</div>
                </div>
              </div>
            </button>

            <button onClick={() => setSelectedId('looker')} className={nodeBtn('looker')}>
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">Looker Studio + GA4</div>
                  <div className="text-[11px] text-slate-500">Management &amp; SEO</div>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Right Inspector */}
        <div className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3.5">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600">
                {active.layer}
              </span>
              <h2 className="mt-2 text-base font-semibold text-slate-900">{active.title}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{active.subtitle}</p>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Data Direction
              </div>
              <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700">
                {active.direction}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Protocol
              </div>
              <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-indigo-700">
                {active.protocol}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Enforced Controls
              </div>
              <ul className="mt-2 space-y-2">
                {active.controls.map((c) => (
                  <li key={c} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
            No unrestricted agent access. External messages and sensitive record changes require
            human approval.
          </div>
        </div>
      </div>
    </div>
  );
};
