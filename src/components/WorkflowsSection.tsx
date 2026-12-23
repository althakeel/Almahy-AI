import React, { useState } from 'react';
import {
  Video,
  MessageSquare,
  ShieldCheck,
  Cpu,
  UserCheck,
  Send,
  FileSpreadsheet,
  FolderArchive,
  BarChart3,
  AlertTriangle,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  GitFork,
  Database,
  Clock,
  Lock,
  Landmark,
  Sliders,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

type FlowId = 'zoom' | 'whatsapp' | 'finance' | 'schedule';

interface GraphNode {
  id: string;
  x: number; // grid col position in 1000-wide viewBox
  y: number; // grid row position in 520-high viewBox
  type: 'TRIGGER' | 'ROUTER' | 'GATEWAY' | 'AI AGENT' | 'HUMAN GATE' | 'ACTION' | 'FALLBACK';
  title: string;
  subtitle: string;
  endpoint: string;
  latency: string;
  retryPolicy: string;
  inputSchema: string;
  outputSchema: string;
  isHumanGate?: boolean;
  isFallback?: boolean;
  icon: React.ReactNode;
}

interface GraphEdge {
  from: string;
  to: string;
  label?: string;
  branch?: 'main' | 'reject' | 'parallel';
}

interface FlowDefinition {
  id: FlowId;
  name: string;
  shortName: string;
  triggerLabel: string;
  avgLatency: string;
  successRate: string;
  runsToday: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
  mainPathOrder: string[][]; // stages for step-by-step execution
  rejectStage: string[];
  autoRun?: boolean; // runs end-to-end without pausing at a human gate
}

const FLOWS: Record<FlowId, FlowDefinition> = {
  zoom: {
    id: 'zoom',
    name: 'Zoom Meeting Intelligence -> Parallel Legal Ops',
    shortName: 'Zoom -> Legal Ops',
    triggerLabel: 'Zoom Webhook · meeting.summary_completed',
    avgLatency: '2.4s (AI) + Human Gate',
    successRate: '99.4%',
    runsToday: 18,
    nodes: [
      {
        id: 'z-trigger',
        x: 20,
        y: 190,
        type: 'TRIGGER',
        title: 'Zoom AI Companion',
        subtitle: 'Summary webhook',
        endpoint: 'POST /v1/webhooks/zoom-companion',
        latency: '85 ms',
        retryPolicy: '3x exponential backoff (HMAC verified)',
        inputSchema: '{ "event": "meeting.summary_completed", "meeting_id": "8842091442" }',
        outputSchema: '{ "consent_verified": true, "host": "tariq@almahy.ae", "summary": "..." }',
        icon: <Video className="h-4 w-4 text-blue-600" />,
      },
      {
        id: 'z-consent',
        x: 225,
        y: 190,
        type: 'ROUTER',
        title: 'Consent & Scope Gate',
        subtitle: 'Verify consent + Case ID',
        endpoint: 'gateway.validateConsentAndCase()',
        latency: '32 ms',
        retryPolicy: 'Fail-closed (drop if consent=false)',
        inputSchema: '{ "consent_verified": true, "topic": "ALM-DXB-2026-118" }',
        outputSchema: '{ "authorized": true, "case_ref": "ALM-DXB-2026-118", "pii_redacted": true }',
        icon: <GitFork className="h-4 w-4 text-slate-700" />,
      },
      {
        id: 'z-block',
        x: 225,
        y: 380,
        type: 'FALLBACK',
        title: 'Drop & Audit Alert',
        subtitle: 'No consent / unknown case',
        endpoint: 'auditLog.recordViolation()',
        latency: '14 ms',
        retryPolicy: 'Immediate WORM write',
        inputSchema: '{ "reason": "CONSENT_MISSING" }',
        outputSchema: '{ "status": "DROPPED", "alert_sent": "it-sec@almahy.ae" }',
        isFallback: true,
        icon: <AlertTriangle className="h-4 w-4 text-rose-600" />,
      },
      {
        id: 'z-agent',
        x: 430,
        y: 190,
        type: 'AI AGENT',
        title: 'Relevance AI Extractor',
        subtitle: 'Decisions, owners, dates',
        endpoint: 'POST relevance.ai/agents/zoom-deadlines-v2',
        latency: '1,840 ms',
        retryPolicy: '2x retry · temp=0.10 · RAG grounded',
        inputSchema: '{ "case_ref": "ALM-DXB-2026-118", "summary_text": "...", "lang": "AR/EN" }',
        outputSchema: '{ "confidence": 0.96, "deadlines": 2, "whatsapp_draft": "..." }',
        icon: <Cpu className="h-4 w-4 text-indigo-600" />,
      },
      {
        id: 'z-gate',
        x: 635,
        y: 190,
        type: 'HUMAN GATE',
        title: 'Lawyer Approval Gate',
        subtitle: 'Verify deadlines & draft',
        endpoint: 'gateway.approvalQueue.hold(APR-041)',
        latency: 'Paused for sign-off',
        retryPolicy: 'Escalates to Senior Partner after 4h',
        inputSchema: '{ "reviewer": "Adv. Tariq", "deadlines": ["2026-12-08", "2026-12-04"] }',
        outputSchema: '{ "decision": "APPROVED", "signed_token": "sig_991a8f..." }',
        isHumanGate: true,
        icon: <UserCheck className="h-4 w-4 text-amber-600" />,
      },
      {
        id: 'z-reject',
        x: 635,
        y: 380,
        type: 'FALLBACK',
        title: 'Return to Lawyer Drafts',
        subtitle: 'Rejected / manual edit',
        endpoint: 'gateway.queue.markRejected()',
        latency: '18 ms',
        retryPolicy: 'No external actions fired',
        inputSchema: '{ "decision": "REJECTED", "feedback": "Date mismatch" }',
        outputSchema: '{ "training_flag": true, "external_writes": 0 }',
        isFallback: true,
        icon: <XCircle className="h-4 w-4 text-rose-600" />,
      },
      {
        id: 'z-sheets',
        x: 845,
        y: 45,
        type: 'ACTION',
        title: 'Google Sheets Sync',
        subtitle: 'Write tasks & deadlines',
        endpoint: 'sheets.spreadsheets.values.append',
        latency: '210 ms',
        retryPolicy: 'Idempotency key per meeting_id',
        inputSchema: '{ "sheet": "Cases_2026", "rows": 2, "token": "sig_991a8f" }',
        outputSchema: '{ "updatedRange": "Cases!A142:G143", "status": "OK" }',
        icon: <FileSpreadsheet className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 'z-wa',
        x: 845,
        y: 165,
        type: 'ACTION',
        title: 'WhatsApp Utility Send',
        subtitle: 'Approved client reminder',
        endpoint: 'POST graph.facebook.com/v21.0/messages',
        latency: '310 ms',
        retryPolicy: 'Duplicate-send lock (24h window)',
        inputSchema: '{ "to": "+97150XXXXXXX", "template": "case_deadline_utility" }',
        outputSchema: '{ "wamid": "wamid.HBgM...", "delivery": "SENT" }',
        icon: <Send className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 'z-drive',
        x: 845,
        y: 285,
        type: 'ACTION',
        title: 'Google Drive Archive',
        subtitle: 'Save approved summary PDF',
        endpoint: 'drive.files.create(caseFolderId)',
        latency: '245 ms',
        retryPolicy: '3x retry · AES-256 at rest',
        inputSchema: '{ "folder": "ALM-DXB-2026-118", "file": "2026-12-01_Summary.pdf" }',
        outputSchema: '{ "fileId": "1xA9...k2", "archived": true }',
        icon: <FolderArchive className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 'z-kpi',
        x: 845,
        y: 405,
        type: 'ACTION',
        title: 'Looker Studio KPIs',
        subtitle: 'Update lawyer SLA metrics',
        endpoint: 'bi.syncAnonymizedMetrics()',
        latency: '115 ms',
        retryPolicy: 'Batch async · PII stripped',
        inputSchema: '{ "lawyer": "Adv. Tariq", "turnaround_sec": 420 }',
        outputSchema: '{ "dataset": "lawyer_kpis_v1", "synced": true }',
        icon: <BarChart3 className="h-4 w-4 text-emerald-600" />,
      },
    ],
    edges: [
      { from: 'z-trigger', to: 'z-consent', branch: 'main' },
      { from: 'z-consent', to: 'z-block', label: 'No Consent', branch: 'reject' },
      { from: 'z-consent', to: 'z-agent', label: 'Verified', branch: 'main' },
      { from: 'z-agent', to: 'z-gate', label: 'Conf ≥ 0.85', branch: 'main' },
      { from: 'z-gate', to: 'z-reject', label: 'Rejected', branch: 'reject' },
      { from: 'z-gate', to: 'z-sheets', label: 'Approved', branch: 'parallel' },
      { from: 'z-gate', to: 'z-wa', branch: 'parallel' },
      { from: 'z-gate', to: 'z-drive', branch: 'parallel' },
      { from: 'z-gate', to: 'z-kpi', branch: 'parallel' },
    ],
    mainPathOrder: [
      ['z-trigger'],
      ['z-consent'],
      ['z-agent'],
      ['z-gate'],
      ['z-sheets', 'z-wa', 'z-drive', 'z-kpi'],
    ],
    rejectStage: ['z-reject'],
  },
  whatsapp: {
    id: 'whatsapp',
    name: 'WhatsApp Client Enquiry -> Identity Gate -> Bilingual RAG Reply',
    shortName: 'WhatsApp Enquiry',
    triggerLabel: 'Meta Webhook · messages.inbound',
    avgLatency: '1.9s (AI) + Human Gate',
    successRate: '99.8%',
    runsToday: 47,
    nodes: [
      {
        id: 'w-trigger',
        x: 20,
        y: 190,
        type: 'TRIGGER',
        title: 'WhatsApp Message',
        subtitle: 'Inbound AR/EN enquiry',
        endpoint: 'POST /v1/webhooks/whatsapp-meta',
        latency: '64 ms',
        retryPolicy: 'Meta webhook signature SHA-256',
        inputSchema: '{ "from": "+97150***4910", "body": "موعد الجلسة القادمة؟" }',
        outputSchema: '{ "msg_id": "wamid.912", "detected_lang": "AR" }',
        icon: <MessageSquare className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 'w-id',
        x: 225,
        y: 190,
        type: 'ROUTER',
        title: 'Identity & Case Gate',
        subtitle: 'Cross-client isolation',
        endpoint: 'gateway.verifyPhoneToCase()',
        latency: '41 ms',
        retryPolicy: 'Strict deny on mismatch',
        inputSchema: '{ "phone": "+97150***4910" }',
        outputSchema: '{ "verified": true, "client": "Khalid Bin Zayed", "case": "ALM-AUH-2026-084" }',
        icon: <ShieldCheck className="h-4 w-4 text-slate-700" />,
      },
      {
        id: 'w-deny',
        x: 225,
        y: 380,
        type: 'FALLBACK',
        title: 'Block & Reception Route',
        subtitle: 'Unverified sender blocked',
        endpoint: 'gateway.blockUnauthorizedLookup()',
        latency: '12 ms',
        retryPolicy: 'Logged to UAE Security Audit',
        inputSchema: '{ "verified": false }',
        outputSchema: '{ "action": "BLOCKED", "reply": "Generic reception handoff" }',
        isFallback: true,
        icon: <AlertTriangle className="h-4 w-4 text-rose-600" />,
      },
      {
        id: 'w-rag',
        x: 430,
        y: 100,
        type: 'GATEWAY',
        title: 'Approved Facts & RAG',
        subtitle: 'Sheets status + FAQ KB',
        endpoint: 'gateway.fetchScopedCaseFacts()',
        latency: '128 ms',
        retryPolicy: 'Excludes privileged internal notes',
        inputSchema: '{ "case_ref": "ALM-AUH-2026-084", "scope": "CLIENT_SAFE" }',
        outputSchema: '{ "next_hearing": "2026-12-14", "stage": "Expert report under review" }',
        icon: <Database className="h-4 w-4 text-indigo-600" />,
      },
      {
        id: 'w-agent',
        x: 430,
        y: 260,
        type: 'AI AGENT',
        title: 'Relevance AI Drafter',
        subtitle: 'Formal AR/EN reply draft',
        endpoint: 'POST relevance.ai/agents/wa-drafter-ar-en',
        latency: '1,420 ms',
        retryPolicy: 'Temp=0.15 · Almahy tone policy',
        inputSchema: '{ "lang": "AR", "facts": { "next_hearing": "2026-12-14" } }',
        outputSchema: '{ "draft_ar": "مرحباً أستاذ خالد...", "confidence": 0.97 }',
        icon: <Cpu className="h-4 w-4 text-indigo-600" />,
      },
      {
        id: 'w-gate',
        x: 640,
        y: 190,
        type: 'HUMAN GATE',
        title: 'Staff Approval Gate',
        subtitle: 'Review & edit AR/EN reply',
        endpoint: 'gateway.approvalQueue.hold(APR-042)',
        latency: 'Paused for review',
        retryPolicy: 'SLA reminder after 30 mins',
        inputSchema: '{ "reviewer": "Adv. Layla Hassan", "lang": "AR" }',
        outputSchema: '{ "decision": "APPROVED", "token": "sig_882c1e" }',
        isHumanGate: true,
        icon: <UserCheck className="h-4 w-4 text-amber-600" />,
      },
      {
        id: 'w-reject',
        x: 640,
        y: 380,
        type: 'FALLBACK',
        title: 'Hold & Log Feedback',
        subtitle: 'Send to Training queue',
        endpoint: 'training.captureRejectionFeedback()',
        latency: '20 ms',
        retryPolicy: 'No WhatsApp sent',
        inputSchema: '{ "decision": "REJECTED" }',
        outputSchema: '{ "saved_to_training_eval": true }',
        isFallback: true,
        icon: <XCircle className="h-4 w-4 text-rose-600" />,
      },
      {
        id: 'w-send',
        x: 845,
        y: 115,
        type: 'ACTION',
        title: 'Send WhatsApp Reply',
        subtitle: 'Dispatch approved message',
        endpoint: 'POST graph.facebook.com/v21.0/messages',
        latency: '290 ms',
        retryPolicy: 'Idempotent delivery lock',
        inputSchema: '{ "to": "+97150***4910", "approval_id": "APR-042" }',
        outputSchema: '{ "status": "DELIVERED", "wamid": "wamid.HBg..." }',
        icon: <Send className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 'w-log',
        x: 845,
        y: 265,
        type: 'ACTION',
        title: 'Case Audit & Sheets Log',
        subtitle: 'Archive communication',
        endpoint: 'auditLog.appendClientComms()',
        latency: '55 ms',
        retryPolicy: '7-year UAE WORM storage',
        inputSchema: '{ "case_ref": "ALM-AUH-2026-084", "approver": "Adv. Layla" }',
        outputSchema: '{ "audit_id": "EVT-9921", "immutable": true }',
        icon: <FileSpreadsheet className="h-4 w-4 text-emerald-600" />,
      },
    ],
    edges: [
      { from: 'w-trigger', to: 'w-id', branch: 'main' },
      { from: 'w-id', to: 'w-deny', label: 'Unverified', branch: 'reject' },
      { from: 'w-id', to: 'w-rag', label: 'Verified', branch: 'main' },
      { from: 'w-rag', to: 'w-agent', branch: 'main' },
      { from: 'w-agent', to: 'w-gate', branch: 'main' },
      { from: 'w-gate', to: 'w-reject', label: 'Rejected', branch: 'reject' },
      { from: 'w-gate', to: 'w-send', label: 'Approved', branch: 'parallel' },
      { from: 'w-gate', to: 'w-log', branch: 'parallel' },
    ],
    mainPathOrder: [
      ['w-trigger'],
      ['w-id'],
      ['w-rag', 'w-agent'],
      ['w-gate'],
      ['w-send', 'w-log'],
    ],
    rejectStage: ['w-reject'],
  },
  finance: {
    id: 'finance',
    name: 'Finance Collections & Invoice Reminder Pipeline',
    shortName: 'Finance Collections',
    triggerLabel: 'Scheduled Trigger · Daily 09:00 GST',
    avgLatency: '1.6s (AI) + Finance Gate',
    successRate: '100%',
    runsToday: 12,
    nodes: [
      {
        id: 'f-trigger',
        x: 20,
        y: 190,
        type: 'TRIGGER',
        title: 'Invoice Sheet Scan',
        subtitle: 'Due in 3 days / overdue',
        endpoint: 'cron.scanFinanceRegistry(09:00 GST)',
        latency: '110 ms',
        retryPolicy: 'Daily idempotent batch',
        inputSchema: '{ "sheet": "Finance_Invoices_2026", "window_days": 3 }',
        outputSchema: '{ "invoice": "INV-2026-309", "balance_aed": 18500 }',
        icon: <Landmark className="h-4 w-4 text-slate-700" />,
      },
      {
        id: 'f-verify',
        x: 240,
        y: 190,
        type: 'GATEWAY',
        title: 'Balance & Window Check',
        subtitle: 'Verify unpaid status',
        endpoint: 'gateway.finance.verifyBalance()',
        latency: '58 ms',
        retryPolicy: 'Skip if settled or reminder sent <7d',
        inputSchema: '{ "invoice": "INV-2026-309" }',
        outputSchema: '{ "unpaid": true, "cooldown_clear": true }',
        icon: <ShieldCheck className="h-4 w-4 text-slate-700" />,
      },
      {
        id: 'f-agent',
        x: 455,
        y: 190,
        type: 'AI AGENT',
        title: 'Relevance AI Finance Draft',
        subtitle: 'Courtesy reminder text',
        endpoint: 'POST relevance.ai/agents/finance-reminder-v1',
        latency: '1,120 ms',
        retryPolicy: 'Strict template compliance',
        inputSchema: '{ "client": "Emirates Horizon", "amount": "AED 18,500" }',
        outputSchema: '{ "template": "invoice_courtesy_en", "ready": true }',
        icon: <Cpu className="h-4 w-4 text-indigo-600" />,
      },
      {
        id: 'f-gate',
        x: 660,
        y: 190,
        type: 'HUMAN GATE',
        title: 'Finance Approval Gate',
        subtitle: 'Confirm balance & release',
        endpoint: 'gateway.approvalQueue.hold(APR-043)',
        latency: 'Paused for Finance',
        retryPolicy: 'Requires Finance role token',
        inputSchema: '{ "approver": "Nadia K. (Finance)" }',
        outputSchema: '{ "decision": "APPROVED", "token": "sig_fin_309" }',
        isHumanGate: true,
        icon: <UserCheck className="h-4 w-4 text-amber-600" />,
      },
      {
        id: 'f-reject',
        x: 660,
        y: 380,
        type: 'FALLBACK',
        title: 'Pause & Reconcile',
        subtitle: 'Payment already received',
        endpoint: 'finance.flagManualReconciliation()',
        latency: '16 ms',
        retryPolicy: 'Suppresses reminder',
        inputSchema: '{ "decision": "REJECTED" }',
        outputSchema: '{ "suppressed": true }',
        isFallback: true,
        icon: <XCircle className="h-4 w-4 text-rose-600" />,
      },
      {
        id: 'f-send',
        x: 855,
        y: 120,
        type: 'ACTION',
        title: 'WhatsApp Reminder',
        subtitle: 'Send utility template',
        endpoint: 'POST graph.facebook.com/v21.0/messages',
        latency: '275 ms',
        retryPolicy: 'Duplicate-send lock active',
        inputSchema: '{ "invoice": "INV-2026-309", "channel": "whatsapp" }',
        outputSchema: '{ "status": "SENT" }',
        icon: <Send className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 'f-log',
        x: 855,
        y: 265,
        type: 'ACTION',
        title: 'Finance Ledger Log',
        subtitle: 'Update reminder timestamp',
        endpoint: 'sheets.finance.updateReminderDate()',
        latency: '92 ms',
        retryPolicy: 'Atomic row update',
        inputSchema: '{ "invoice": "INV-2026-309", "reminded_at": "2026-12-01" }',
        outputSchema: '{ "logged": true }',
        icon: <FileSpreadsheet className="h-4 w-4 text-emerald-600" />,
      },
    ],
    edges: [
      { from: 'f-trigger', to: 'f-verify', branch: 'main' },
      { from: 'f-verify', to: 'f-agent', label: 'Unpaid', branch: 'main' },
      { from: 'f-agent', to: 'f-gate', branch: 'main' },
      { from: 'f-gate', to: 'f-reject', label: 'Rejected', branch: 'reject' },
      { from: 'f-gate', to: 'f-send', label: 'Approved', branch: 'parallel' },
      { from: 'f-gate', to: 'f-log', branch: 'parallel' },
    ],
    mainPathOrder: [
      ['f-trigger'],
      ['f-verify'],
      ['f-agent'],
      ['f-gate'],
      ['f-send', 'f-log'],
    ],
    rejectStage: ['f-reject'],
  },
  schedule: {
    id: 'schedule',
    name: 'Auto-Schedule Client Meeting -> Human-Like Chat / Voice Booking',
    shortName: 'Auto-Schedule Meeting',
    triggerLabel: 'WhatsApp inbound · Phone Agent call',
    avgLatency: '3.1s per reply · fully automatic',
    successRate: '98.7%',
    runsToday: 23,
    autoRun: true,
    nodes: [
      {
        id: 's-trigger',
        x: 20,
        y: 190,
        type: 'TRIGGER',
        title: 'Client Asks for Meeting',
        subtitle: 'WhatsApp msg or phone call',
        endpoint: 'Relevance AI WhatsApp Trigger / Phone Agent (voice)',
        latency: '70 ms',
        retryPolicy: 'Conversation history loaded on every turn',
        inputSchema: '{ "channel": "whatsapp", "from": "+97150***4910", "text": "هل يمكن ترتيب اجتماع الأسبوع القادم؟" }',
        outputSchema: '{ "intent": "SCHEDULE_MEETING", "lang": "AR", "thread_id": "chat_ID456" }',
        icon: <MessageSquare className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 's-id',
        x: 225,
        y: 190,
        type: 'ROUTER',
        title: 'Identity & Case Gate',
        subtitle: 'Verify client + assigned lawyer',
        endpoint: 'gateway.verifyPhoneToCase()',
        latency: '41 ms',
        retryPolicy: 'Strict deny on mismatch',
        inputSchema: '{ "phone": "+97150***4910" }',
        outputSchema: '{ "verified": true, "case": "ALM-AUH-2026-084", "lawyer": "Adv. Layla Hassan" }',
        icon: <ShieldCheck className="h-4 w-4 text-slate-700" />,
      },
      {
        id: 's-block',
        x: 225,
        y: 380,
        type: 'FALLBACK',
        title: 'Unknown Contact',
        subtitle: 'Hand off to reception',
        endpoint: 'gateway.blockUnauthorizedLookup()',
        latency: '12 ms',
        retryPolicy: 'No case data shared · logged',
        inputSchema: '{ "verified": false }',
        outputSchema: '{ "action": "HANDOFF_RECEPTION", "booked": false }',
        isFallback: true,
        icon: <AlertTriangle className="h-4 w-4 text-rose-600" />,
      },
      {
        id: 's-agent',
        x: 430,
        y: 190,
        type: 'AI AGENT',
        title: 'Relevance AI Scheduler',
        subtitle: 'Talks like a human assistant',
        endpoint: 'Relevance AI Agent (WhatsApp chat + Phone Agent voice)',
        latency: '1,350 ms',
        retryPolicy: 'Formal AR/EN tone · discloses it is an AI assistant',
        inputSchema: '{ "lang": "AR", "case": "ALM-AUH-2026-084", "goal": "book 30-min consultation" }',
        outputSchema: '{ "reply": "أهلاً أستاذ خالد، يتوفر الثلاثاء 10:00 أو 14:30. أيهما يناسبكم؟", "slot_agreed": "2026-12-08T10:00+04:00" }',
        icon: <Cpu className="h-4 w-4 text-indigo-600" />,
      },
      {
        id: 's-escalate',
        x: 430,
        y: 380,
        type: 'FALLBACK',
        title: 'Escalate to Lawyer',
        subtitle: 'Legal advice / complaint',
        endpoint: 'slack.notify(lawyer) + gateway.queue.hold()',
        latency: '60 ms',
        retryPolicy: 'Agent stops replying · human takes over thread',
        inputSchema: '{ "reason": "OUT_OF_SCOPE_LEGAL_QUESTION" }',
        outputSchema: '{ "handoff": true, "assigned": "Adv. Layla Hassan" }',
        isFallback: true,
        icon: <UserCheck className="h-4 w-4 text-rose-600" />,
      },
      {
        id: 's-cal',
        x: 635,
        y: 190,
        type: 'GATEWAY',
        title: 'Calendar & Policy Check',
        subtitle: 'Free/busy, hours, buffers',
        endpoint: 'Google Calendar · Check availability tool',
        latency: '180 ms',
        retryPolicy: 'Re-offer slots if double-booked · 15 min buffer',
        inputSchema: '{ "lawyer": "layla@almahy.ae", "slot": "2026-12-08T10:00+04:00", "duration_min": 30 }',
        outputSchema: '{ "free": true, "within_working_hours": true, "buffer_ok": true }',
        icon: <Clock className="h-4 w-4 text-slate-700" />,
      },
      {
        id: 's-zoom',
        x: 845,
        y: 45,
        type: 'ACTION',
        title: 'Create Zoom Meeting',
        subtitle: 'Join link + passcode',
        endpoint: 'POST api.zoom.us/v2/users/{lawyer}/meetings',
        latency: '420 ms',
        retryPolicy: 'Server-to-Server OAuth · waiting room on',
        inputSchema: '{ "topic": "Consultation ALM-AUH-2026-084", "start_time": "2026-12-08T10:00:00+04:00", "duration": 30 }',
        outputSchema: '{ "meeting_id": "8842091442", "join_url": "https://zoom.us/j/8842091442" }',
        icon: <Video className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 's-confirm',
        x: 845,
        y: 165,
        type: 'ACTION',
        title: 'Confirm to Client',
        subtitle: 'WhatsApp message with link',
        endpoint: 'POST graph.facebook.com/v21.0/messages',
        latency: '290 ms',
        retryPolicy: 'Duplicate-send lock · same thread',
        inputSchema: '{ "to": "+97150***4910", "text": "تم تأكيد الاجتماع... الرابط: zoom.us/j/8842091442" }',
        outputSchema: '{ "status": "DELIVERED" }',
        icon: <Send className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 's-calevent',
        x: 845,
        y: 285,
        type: 'ACTION',
        title: 'Lawyer Calendar + Sheets',
        subtitle: 'Event and case log row',
        endpoint: 'Google Calendar create event + Sheets append',
        latency: '240 ms',
        retryPolicy: 'Idempotency key per thread_id',
        inputSchema: '{ "attendees": ["layla@almahy.ae"], "case": "ALM-AUH-2026-084" }',
        outputSchema: '{ "event_id": "evt_81x", "sheets_row": "Meetings!A58" }',
        icon: <FileSpreadsheet className="h-4 w-4 text-emerald-600" />,
      },
      {
        id: 's-remind',
        x: 845,
        y: 405,
        type: 'ACTION',
        title: 'Schedule Reminders',
        subtitle: '24h and 1h before',
        endpoint: 'gateway.scheduler.enqueue(WhatsApp utility)',
        latency: '55 ms',
        retryPolicy: 'Cancelled automatically if meeting is moved',
        inputSchema: '{ "meeting_id": "8842091442", "offsets": ["-24h", "-1h"] }',
        outputSchema: '{ "queued": 2 }',
        icon: <Clock className="h-4 w-4 text-emerald-600" />,
      },
    ],
    edges: [
      { from: 's-trigger', to: 's-id', branch: 'main' },
      { from: 's-id', to: 's-block', label: 'Unverified', branch: 'reject' },
      { from: 's-id', to: 's-agent', label: 'Verified', branch: 'main' },
      { from: 's-agent', to: 's-escalate', label: 'Out of scope', branch: 'reject' },
      { from: 's-agent', to: 's-cal', label: 'Slot agreed', branch: 'main' },
      { from: 's-cal', to: 's-zoom', label: 'Free', branch: 'parallel' },
      { from: 's-cal', to: 's-confirm', branch: 'parallel' },
      { from: 's-cal', to: 's-calevent', branch: 'parallel' },
      { from: 's-cal', to: 's-remind', branch: 'parallel' },
    ],
    mainPathOrder: [
      ['s-trigger'],
      ['s-id'],
      ['s-agent'],
      ['s-cal'],
      ['s-zoom', 's-confirm', 's-calevent', 's-remind'],
    ],
    rejectStage: ['s-escalate'],
  },
};

const NODE_W = 172;
const NODE_H = 82;

interface WorkflowsSectionProps {
  onLogAudit: (
    actor: string,
    caseRef: string,
    action: string,
    target: string,
    outcome?: 'Approved' | 'Blocked' | 'Logged' | 'Verified'
  ) => void;
}

export const WorkflowsSection: React.FC<WorkflowsSectionProps> = ({ onLogAudit }) => {
  const [flowId, setFlowId] = useState<FlowId>('schedule');
  const flow = FLOWS[flowId];

  const [selectedNodeId, setSelectedNodeId] = useState<string>(flow.nodes[3].id);
  const [stageIdx, setStageIdx] = useState<number>(-1);
  const [pausedAtGate, setPausedAtGate] = useState<boolean>(false);
  const [rejectedRun, setRejectedRun] = useState<boolean>(false);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(85);
  const [zoom, setZoom] = useState<number>(0.88);
  const [showInspector, setShowInspector] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => {
      const next = !prev;
      setZoom(next ? 1.1 : 0.88);
      return next;
    });
  };

  const selectedNode =
    flow.nodes.find((n) => n.id === selectedNodeId) ?? flow.nodes[0];

  const switchFlow = (next: FlowId) => {
    setFlowId(next);
    setSelectedNodeId(FLOWS[next].nodes[0].id);
    setStageIdx(-1);
    setPausedAtGate(false);
    setRejectedRun(false);
  };

  const runSimulation = () => {
    setRejectedRun(false);
    setPausedAtGate(false);
    setStageIdx(0);
    setTimeout(() => setStageIdx(1), 500);
    setTimeout(() => setStageIdx(2), 1000);
    if (flow.autoRun) {
      setTimeout(() => setStageIdx(3), 1550);
      setTimeout(() => setStageIdx(4), 2150);
      setTimeout(() => {
        setStageIdx(5);
        onLogAudit(
          'Relevance AI Scheduler',
          'ALM-AUH-2026-084',
          'Auto-booked client meeting: Zoom link created, client confirmed on WhatsApp, reminders queued',
          flow.shortName,
          'Logged'
        );
      }, 2900);
      return;
    }
    setTimeout(() => {
      setStageIdx(3);
      setPausedAtGate(true);
      const gateNode = flow.nodes.find((n) => n.isHumanGate);
      if (gateNode) setSelectedNodeId(gateNode.id);
    }, 1550);
  };

  const handleGateDecision = (approved: boolean) => {
    setPausedAtGate(false);
    if (approved) {
      setStageIdx(4);
      onLogAudit(
        'Authorized Reviewer',
        flowId === 'zoom'
          ? 'ALM-DXB-2026-118'
          : flowId === 'whatsapp'
          ? 'ALM-AUH-2026-084'
          : 'INV-2026-309',
        `Approved ${flow.shortName} gate -> parallel downstream actions executed`,
        flow.shortName,
        'Approved'
      );
      setTimeout(() => setStageIdx(5), 750);
    } else {
      setRejectedRun(true);
      setStageIdx(5);
      onLogAudit(
        'Authorized Reviewer',
        flowId === 'zoom'
          ? 'ALM-DXB-2026-118'
          : flowId === 'whatsapp'
          ? 'ALM-AUH-2026-084'
          : 'INV-2026-309',
        `Rejected ${flow.shortName} gate -> routed to fallback branch (0 external writes)`,
        flow.shortName,
        'Blocked'
      );
    }
  };

  const getNodeState = (nodeId: string) => {
    if (rejectedRun && flow.rejectStage.includes(nodeId)) return 'rejected';
    if (stageIdx < 0) return 'idle';
    for (let i = 0; i < flow.mainPathOrder.length; i++) {
      if (flow.mainPathOrder[i].includes(nodeId)) {
        if (rejectedRun && i === 4) return 'idle';
        if (stageIdx > i) return 'done';
        if (stageIdx === i) return 'active';
      }
    }
    return 'idle';
  };

  const badgeTone = (type: GraphNode['type']) => {
    switch (type) {
      case 'TRIGGER':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'ROUTER':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'GATEWAY':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'AI AGENT':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'HUMAN GATE':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'ACTION':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'FALLBACK':
        return 'bg-rose-50 text-rose-700 border-rose-200';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Pipeline Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Automation Flow Canvas
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Multi-branch orchestration diagrams with conditional routing, human approval gates, and parallel downstream execution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs">
            {(['schedule', 'zoom', 'whatsapp', 'finance'] as FlowId[]).map((id) => (
              <button
                key={id}
                onClick={() => switchFlow(id)}
                className={`rounded-md px-3 py-1.5 font-medium transition cursor-pointer ${
                  flowId === id
                    ? 'bg-[#008069] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {FLOWS[id].shortName}
              </button>
            ))}
          </div>

          {stageIdx >= 0 && (
            <button
              onClick={() => {
                setStageIdx(-1);
                setPausedAtGate(false);
                setRejectedRun(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          <button
            onClick={runSimulation}
            disabled={stageIdx >= 0 && stageIdx < 5}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#008069] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#075e54] disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            Test Pipeline
          </button>
        </div>
      </div>

      {/* Pipeline Telemetry Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="text-[11px] font-medium text-slate-500">Trigger Source</div>
          <div className="mt-0.5 truncate font-mono text-xs font-semibold text-slate-900">
            {flow.triggerLabel}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="text-[11px] font-medium text-slate-500">Avg Execution Latency</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
            {flow.avgLatency}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="text-[11px] font-medium text-slate-500">Completion Rate (7d)</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-emerald-700">
            {flow.successRate}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="text-[11px] font-medium text-slate-500">Executions Today</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
            {flow.runsToday} runs · 0 bypasses
          </div>
        </div>
      </div>

      {/* Main Split: Interactive Node Graph + Technical Node Inspector */}
      <div
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex flex-col bg-[#F8FAFC] p-4 sm:p-5'
            : 'grid grid-cols-1 gap-5 xl:grid-cols-12'
        }
      >
        {/* Left: Scrollable SVG + HTML Node Graph Canvas */}
        <div
          className={`${
            isFullscreen
              ? 'flex-1 min-h-0'
              : showInspector
              ? 'xl:col-span-8'
              : 'xl:col-span-12'
          } rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col`}
        >
          {/* Canvas Size & Zoom Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <span>{flow.name}</span>
              {isFullscreen && (
                <button
                  onClick={runSimulation}
                  disabled={stageIdx >= 0 && stageIdx < 5}
                  className="ml-2 inline-flex items-center gap-1 rounded-md bg-[#008069] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#075e54] disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3 w-3" />
                  Test Pipeline
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                <button
                  onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
                  title="Zoom out"
                  className="rounded p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="w-11 text-center font-mono text-[11px] text-slate-700">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((z) => Math.min(1.45, +(z + 0.1).toFixed(2)))}
                  title="Zoom in"
                  className="rounded p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setZoom(isFullscreen ? 1.15 : showInspector ? 0.78 : 1.0)}
                  className="ml-0.5 rounded border-l border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  Fit
                </button>
              </div>

              {!isFullscreen && (
                <button
                  onClick={() => setShowInspector((s) => !s)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  title={showInspector ? 'Hide Node Inspector for wider canvas' : 'Show Node Inspector'}
                >
                  {showInspector ? (
                    <>
                      <PanelRightClose className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Wider Canvas</span>
                    </>
                  ) : (
                    <>
                      <PanelRightOpen className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Inspector</span>
                    </>
                  )}
                </button>
              )}

              <button
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1 rounded-lg bg-[#008069] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#075e54] cursor-pointer"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    Exit Fullscreen
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    Expand Fullscreen
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Interactive Gate Action Bar when paused */}
          {pausedAtGate && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-900">
                <Lock className="h-4 w-4 text-amber-600" />
                Pipeline paused at Human Approval Gate. Choose a branch to test:
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleGateDecision(false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject (Fallback Branch)
                </button>
                <button
                  onClick={() => handleGateDecision(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#008069] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#075e54] cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Approve (Parallel Fan-Out)
                </button>
              </div>
            </div>
          )}

          <div className={`canvas-grid relative overflow-auto p-5 ${isFullscreen ? 'flex-1' : 'min-h-[520px]'}`}>
            <div
              style={{
                width: Math.round(1040 * zoom),
                height: Math.round(500 * zoom),
              }}
            >
              <div
                className="relative origin-top-left transition-transform duration-150"
                style={{
                  width: 1040,
                  height: 500,
                  transform: `scale(${zoom})`,
                }}
              >
              {/* SVG Edges Layer */}
              <svg
                width={1040}
                height={500}
                className="pointer-events-none absolute inset-0"
              >
                <defs>
                  <marker
                    id="arrow-slate"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
                  </marker>
                  <marker
                    id="arrow-active"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
                  </marker>
                  <marker
                    id="arrow-reject"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48" />
                  </marker>
                </defs>

                {flow.edges.map((edge) => {
                  const fromNode = flow.nodes.find((n) => n.id === edge.from);
                  const toNode = flow.nodes.find((n) => n.id === edge.to);
                  if (!fromNode || !toNode) return null;

                  const isVertical = fromNode.x === toNode.x;
                  const x1 = isVertical ? fromNode.x + NODE_W / 2 : fromNode.x + NODE_W;
                  const y1 = isVertical ? fromNode.y + NODE_H : fromNode.y + NODE_H / 2;
                  const x2 = isVertical ? toNode.x + NODE_W / 2 : toNode.x;
                  const y2 = isVertical ? toNode.y : toNode.y + NODE_H / 2;

                  const midX = (x1 + x2) / 2;
                  const pathD = isVertical
                    ? `M ${x1} ${y1} L ${x2} ${y2}`
                    : `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

                  const fromState = getNodeState(fromNode.id);
                  const toState = getNodeState(toNode.id);
                  const isRejectActive =
                    rejectedRun && edge.branch === 'reject' && toState === 'rejected';
                  const isMainActive =
                    !isRejectActive &&
                    (fromState === 'done' || fromState === 'active') &&
                    (toState === 'done' || toState === 'active');

                  const strokeColor = isRejectActive
                    ? '#e11d48'
                    : isMainActive
                    ? '#10b981'
                    : edge.branch === 'reject'
                    ? '#fda4af'
                    : '#cbd5e1';

                  const marker = isRejectActive
                    ? 'url(#arrow-reject)'
                    : isMainActive
                    ? 'url(#arrow-active)'
                    : 'url(#arrow-slate)';

                  return (
                    <g key={`${edge.from}-${edge.to}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isMainActive || isRejectActive ? 2.5 : 1.75}
                        strokeDasharray={edge.branch === 'reject' && !isRejectActive ? '4 4' : undefined}
                        className={isMainActive || isRejectActive ? 'animate-flow' : undefined}
                        markerEnd={marker}
                      />
                      {edge.label && (
                        <g transform={`translate(${(x1 + x2) / 2}, ${(y1 + y2) / 2 - 6})`}>
                          <rect
                            x="-32"
                            y="-9"
                            width="64"
                            height="16"
                            rx="4"
                            fill="#ffffff"
                            stroke="#e2e8f0"
                          />
                          <text
                            textAnchor="middle"
                            y="3"
                            className="fill-slate-600 font-mono text-[9px] font-medium"
                          >
                            {edge.label}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Positioned Interactive Nodes */}
              {flow.nodes.map((node) => {
                const state = getNodeState(node.id);
                const isSelected = selectedNode.id === node.id;
                return (
                  <button
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    style={{
                      left: node.x,
                      top: node.y,
                      width: NODE_W,
                      height: NODE_H,
                    }}
                    className={`absolute rounded-xl border bg-white p-2.5 text-left shadow-xs transition cursor-pointer flex flex-col justify-between ${
                      state === 'rejected'
                        ? 'border-rose-500 ring-2 ring-rose-100'
                        : state === 'active'
                        ? node.isHumanGate
                          ? 'border-amber-500 ring-2 ring-amber-200'
                          : 'border-indigo-600 ring-2 ring-indigo-100'
                        : state === 'done'
                        ? 'border-emerald-400'
                        : isSelected
                        ? 'border-slate-900 ring-2 ring-slate-200'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${badgeTone(
                          node.type
                        )}`}
                      >
                        {node.type}
                      </span>
                      {state === 'done' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      ) : state === 'rejected' ? (
                        <XCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                      ) : (
                        node.icon
                      )}
                    </div>

                    <div>
                      <div className="truncate text-xs font-semibold text-slate-900">
                        {node.title}
                      </div>
                      <div className="truncate text-[10px] text-slate-500">
                        {node.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
              </div>
            </div>
          </div>

          {/* Canvas Footer Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Executed Path
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Human Approval Gate
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Conditional Fallback / Block
              </span>
            </div>
            <span>Click any node to inspect schema &amp; routing rules</span>
          </div>
        </div>

        {/* Right: Technical Node Inspector */}
        {!isFullscreen && showInspector && (
        <div className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${badgeTone(
                    selectedNode.type
                  )}`}
                >
                  {selectedNode.type}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                  <Clock className="h-3 w-3" />
                  {selectedNode.latency}
                </span>
              </div>
              <h2 className="mt-2 text-base font-semibold text-slate-900">
                {selectedNode.title}
              </h2>
              <p className="text-xs text-slate-500">{selectedNode.subtitle}</p>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Endpoint / Binding
              </div>
              <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-indigo-700 break-all">
                {selectedNode.endpoint}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Policy &amp; Retry Handling
              </div>
              <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                {selectedNode.retryPolicy}
              </div>
            </div>

            {selectedNode.type === 'AI AGENT' && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-indigo-900">
                    <Sliders className="h-3.5 w-3.5" />
                    Confidence Gate Threshold
                  </span>
                  <span className="font-mono font-semibold text-indigo-700">
                    {(confidenceThreshold / 100).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={98}
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="text-[11px] text-indigo-700/80">
                  Outputs below {(confidenceThreshold / 100).toFixed(2)} escalate automatically to Senior Partner review.
                </div>
              </div>
            )}

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Input Payload
              </div>
              <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-100">
                {selectedNode.inputSchema}
              </pre>
            </div>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Output Payload
              </div>
              <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-emerald-300">
                {selectedNode.outputSchema}
              </pre>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
