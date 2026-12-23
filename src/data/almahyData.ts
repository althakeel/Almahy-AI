import { ApprovalItem, AuditEntry, IntegrationConfig } from '../types';

export const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'APR-041',
    source: 'Zoom Companion',
    caseRef: 'ALM-DXB-2026-118',
    clientName: 'Al Noor Commercial Holdings LLC',
    language: 'AR / EN',
    owner: 'Adv. Tariq Al-Mansoori',
    timestamp: '13:34',
    summary:
      'Zoom consultation summary parsed by Relevance AI: 2 court deadlines & 1 client document follow-up extracted.',
    proposedAction: 'Update Sheets Task Registry + Queue WhatsApp Reminder',
    draftContent:
      'Extracted Tasks:\n1. File supplemental commercial memo — Owner: Adv. Tariq — Due: 08 Dec 2026\n2. Collect attested POA copy — Owner: Paralegal Sara — Due: 04 Dec 2026\n\nWhatsApp Utility Draft:\n"Dear Al Noor Holdings, following today\'s consultation for Case ALM-DXB-2026-118, please share the attested POA copy by 4 Dec 2026."',
    destination: 'Google Sheets (Cases) + WhatsApp Business API',
    status: 'pending',
  },
  {
    id: 'APR-042',
    source: 'WhatsApp API',
    caseRef: 'ALM-AUH-2026-084',
    clientName: 'Khalid Bin Zayed',
    language: 'AR',
    owner: 'Adv. Layla Hassan',
    timestamp: '13:29',
    summary:
      'Verified client requested next hearing date and expert report status via WhatsApp.',
    proposedAction: 'Send WhatsApp Reply & Log Communication',
    draftContent:
      'مرحباً أستاذ خالد،\nبخصوص القضية رقم ALM-AUH-2026-084، تم استلام تقرير الخبير الأولي وجاري مراجعته من قبل المحامي المختص. الجلسة القادمة محددة بتاريخ 14 ديسمبر 2026.\nسيتم التواصل معكم فور جاهزية المذكرة التعقيبية.\n— مكتب الماحي للمحاماة',
    destination: 'WhatsApp Business API + Case Log',
    status: 'pending',
  },
  {
    id: 'APR-043',
    source: 'Finance Gateway',
    caseRef: 'INV-2026-309',
    clientName: 'Emirates Horizon Logistics',
    language: 'EN',
    owner: 'Nadia K. (Finance)',
    timestamp: '13:15',
    summary:
      'Retainer milestone #2 invoice due in 3 days. Balance verified against Finance sheet.',
    proposedAction: 'Send WhatsApp Payment Reminder',
    draftContent:
      'Dear Emirates Horizon Logistics Finance Team, this is a courtesy reminder that Invoice #INV-2026-309 (AED 18,500) for Case ALM-DXB-2026-092 is due on 04 Dec 2026.',
    destination: 'WhatsApp Business API + Finance Log',
    status: 'pending',
  },
  {
    id: 'APR-040',
    source: 'WhatsApp API',
    caseRef: 'ALM-AUH-2026-071',
    clientName: 'Gulf Meridian Trading',
    language: 'EN',
    owner: 'Adv. Layla Hassan',
    timestamp: '12:48',
    summary: 'Client asked for copy of filed court submission receipt.',
    proposedAction: 'Send Receipt Reference & Log Communication',
    draftContent:
      'Hello Gulf Meridian team, your court submission receipt for Case ALM-AUH-2026-071 (Ref #DC-88412) has been filed. Your assigned counsel will share the stamped PDF via Drive.',
    destination: 'WhatsApp Business API + Case Log',
    status: 'approved',
  },
];

export const INITIAL_AUDIT_LOGS: AuditEntry[] = [
  {
    id: 'EVT-9914',
    time: '13:34:12',
    actor: 'Almahy Gateway',
    caseRef: 'ALM-DXB-2026-118',
    action: 'Blocked unverified phone +971 50 *** 8821 from case lookup',
    target: 'Cross-Client Isolation',
    outcome: 'Blocked',
  },
  {
    id: 'EVT-9913',
    time: '13:34:02',
    actor: 'Relevance AI (zoom-v2)',
    caseRef: 'ALM-DXB-2026-118',
    action: 'Queued 2 extracted deadlines & 1 WhatsApp draft for lawyer review',
    target: 'APR-041',
    outcome: 'Logged',
  },
  {
    id: 'EVT-9912',
    time: '13:33:48',
    actor: 'Zoom Companion Webhook',
    caseRef: 'ALM-DXB-2026-118',
    action: 'Verified HMAC signature & participant consent (4/4) — summary ingested',
    target: 'Meeting #884-2091-442',
    outcome: 'Verified',
  },
  {
    id: 'EVT-9911',
    time: '13:29:15',
    actor: 'Almahy Gateway',
    caseRef: 'ALM-AUH-2026-084',
    action: 'Verified inbound WhatsApp sender identity against client registry',
    target: 'WhatsApp API',
    outcome: 'Verified',
  },
  {
    id: 'EVT-9910',
    time: '12:49:03',
    actor: 'Adv. Layla Hassan',
    caseRef: 'ALM-AUH-2026-071',
    action: 'Approved outbound WhatsApp reply & archived communication',
    target: 'APR-040',
    outcome: 'Approved',
  },
];

export const INITIAL_INTEGRATIONS: IntegrationConfig[] = [
  {
    id: 'relevance',
    name: 'Relevance AI',
    category: 'Agent Orchestration',
    description: 'Extracts Zoom decisions/deadlines and drafts AR/EN client replies via controlled API calls.',
    status: 'connected',
    latencyMs: 142,
    lastSync: '2 mins ago',
    enforceHumanGate: true,
    fields: [
      {
        key: 'region',
        label: 'Region / Cluster',
        value: 'd7b62b',
        placeholder: 'e.g. d7b62b',
        help: 'Your Relevance AI workspace region (from app.relevanceai.com/workspace/d7b62b/...)',
      },
      {
        key: 'projectId',
        label: 'Project ID',
        value: 'ce1ca625-1d96-58be-8d61-584399d3a845',
        placeholder: 'Project UUID',
        help: 'Your Relevance AI Project UUID',
      },
      {
        key: 'apiKey',
        label: 'API Key',
        value: 'rel_live_98341029384710298f3a',
        secret: true,
        placeholder: 'rel_live_...',
        help: 'Scoped to read/draft only. Zero direct write credentials.',
      },
      {
        key: 'zoomAgentId',
        label: 'Zoom Extraction Agent ID',
        value: 'agent-zoom-deadlines-v2',
        placeholder: 'Agent ID',
      },
      {
        key: 'enquiryAgentId',
        label: 'Client Enquiry Agent ID',
        value: 'agent-whatsapp-drafter-ar-en',
        placeholder: 'Agent ID',
      },
    ],
    webhookEndpoint: 'https://gateway.almahy.ae/v1/webhooks/relevance-ai',
    securityPolicy:
      'Agents have no direct credentials to WhatsApp or Google Sheets. All structured outputs route back to Almahy Gateway Approval Queue.',
    samplePayload: `{
  "agent_id": "agent-zoom-deadlines-v2",
  "trace_id": "tr_almahy_9821a",
  "case_ref": "ALM-DXB-2026-118",
  "actions": [
    { "type": "sheets_task", "owner": "Adv. Tariq", "due": "2026-12-08" },
    { "type": "whatsapp_draft", "template": "case_deadline_utility", "requires_approval": true }
  ]
}`,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business API',
    category: 'Client Messaging',
    description: 'Handles verified inbound client enquiries and human-approved outbound reminders.',
    status: 'sandbox',
    latencyMs: 96,
    lastSync: '5 mins ago',
    enforceHumanGate: true,
    fields: [
      {
        key: 'phoneNumberId',
        label: 'Phone Number ID',
        value: '104829104728192',
        placeholder: 'Meta Phone Number ID',
        help: 'Use test number during Pilot mode',
      },
      {
        key: 'wabaId',
        label: 'Business Account (WABA) ID',
        value: '992018471029384',
        placeholder: 'WABA ID',
      },
      {
        key: 'accessToken',
        label: 'System User Access Token',
        value: 'EAAGm0PX4ZCps8102938471029xQ',
        secret: true,
        placeholder: 'Meta Permanent Token',
      },
      {
        key: 'verifyToken',
        label: 'Webhook Verify Token',
        value: 'almahy_wa_verify_2026_uae',
        placeholder: 'Verify token string',
      },
    ],
    webhookEndpoint: 'https://gateway.almahy.ae/v1/webhooks/whatsapp-meta',
    securityPolicy:
      'Sender phone number is verified against client registry before any case lookup. Outbound messages require signed approval ID + idempotency key.',
    samplePayload: `{
  "messaging_product": "whatsapp",
  "to": "+97150XXXXXXX",
  "type": "template",
  "template": {
    "name": "almahy_case_update_ar_en",
    "language": { "code": "ar" }
  },
  "gateway_approval_id": "APR-042"
}`,
  },
  {
    id: 'zoom',
    name: 'Zoom AI Companion',
    category: 'Meeting Intelligence',
    description: 'Ingests participant-consented meeting summaries to extract legal tasks and deadlines.',
    status: 'connected',
    latencyMs: 118,
    lastSync: '11 mins ago',
    enforceHumanGate: true,
    fields: [
      {
        key: 'accountId',
        label: 'Zoom Account ID',
        value: 'zAcc_AlmahyLegalUAE',
        placeholder: 'Server-to-Server Account ID',
      },
      {
        key: 'clientId',
        label: 'OAuth Client ID',
        value: 'zCli_94810283_almahy',
        placeholder: 'Client ID',
      },
      {
        key: 'clientSecret',
        label: 'OAuth Client Secret',
        value: 'zm_secret_placeholder_replace_me',
        secret: true,
        placeholder: 'From Zoom Marketplace app',
        help: 'Server-to-Server OAuth app. Used to create meetings on behalf of lawyers.',
      },
      {
        key: 'scopes',
        label: 'Granted Scopes',
        value: 'Create/read meetings, read users, read meeting summary',
        placeholder: 'Pick from the scope list in the Zoom app',
        help: 'Select the exact scope names offered in your Zoom app settings.',
      },
      {
        key: 'hostEmails',
        label: 'Lawyer Host Emails (can be scheduled for)',
        value: 'tariq@almahy.ae, layla@almahy.ae',
        placeholder: 'comma separated',
      },
      {
        key: 'webhookSecret',
        label: 'Webhook Secret Token',
        value: 'zm_whsec_91029384710294c1e',
        secret: true,
        placeholder: 'HMAC-SHA256 Secret',
      },
      {
        key: 'eventSub',
        label: 'Subscribed Event',
        value: 'meeting.summary_completed',
        placeholder: 'meeting.summary_completed',
      },
    ],
    webhookEndpoint: 'https://gateway.almahy.ae/v1/webhooks/zoom-companion',
    securityPolicy:
      'Strictly enforces participant consent flag. Raw meeting audio/video stays inside Zoom; only verified summary text is forwarded to Relevance AI.',
    samplePayload: `{
  "event": "meeting.summary_completed",
  "payload": {
    "meeting_id": "8842091442",
    "consent_verified": true,
    "host_email": "tariq@almahy.ae",
    "topic": "Al Noor Commercial Case Review (ALM-DXB-2026-118)"
  }
}`,
  },
  {
    id: 'calendar',
    name: 'Google Calendar',
    category: 'Lawyer Availability & Booking',
    description: 'Lets the Relevance AI scheduler check each lawyer\'s free/busy time and create events.',
    status: 'sandbox',
    latencyMs: 82,
    lastSync: '6 mins ago',
    enforceHumanGate: false,
    fields: [
      {
        key: 'calendars',
        label: 'Lawyer Calendars Shared with Agent',
        value: 'tariq@almahy.ae, layla@almahy.ae',
        placeholder: 'comma separated calendar emails',
      },
      {
        key: 'workingHours',
        label: 'Booking Hours (GST)',
        value: 'Sun-Thu 09:00-17:00',
        placeholder: 'e.g. Sun-Thu 09:00-17:00',
      },
      {
        key: 'duration',
        label: 'Default Meeting Length (min) / Buffer (min)',
        value: '30 / 15',
        placeholder: '30 / 15',
      },
      {
        key: 'maxAhead',
        label: 'Max Days Ahead a Client Can Book',
        value: '30',
        placeholder: '30',
      },
    ],
    webhookEndpoint: 'https://gateway.almahy.ae/v1/connectors/google-calendar/availability',
    securityPolicy:
      'Agent sees only free/busy and meeting titles needed to book. Client-facing messages never reveal other clients or lawyer private events. Turn the gate ON to require lawyer approval per booking.',
    samplePayload: `{
  "connector": "google_calendar",
  "action": "freebusy.query",
  "calendars": ["layla@almahy.ae"],
  "timeMin": "2026-12-08T09:00:00+04:00",
  "timeMax": "2026-12-08T17:00:00+04:00"
}`,
  },
  {
    id: 'phone',
    name: 'Relevance AI Phone Agent',
    category: 'Voice Calls to Clients',
    description: 'Voice agent that speaks with clients on calls to confirm or arrange meetings.',
    status: 'sandbox',
    latencyMs: 210,
    lastSync: 'Not called yet',
    enforceHumanGate: true,
    fields: [
      {
        key: 'agentId',
        label: 'Phone Agent ID',
        value: 'agent-phone-scheduler-ar-en',
        placeholder: 'Agent ID',
      },
      {
        key: 'number',
        label: 'Outbound Phone Number',
        value: 'Relevance-provided or Twilio number',
        placeholder: '+971...',
        help: 'Choose a number provided by Relevance AI, or connect your own Twilio number.',
      },
      {
        key: 'voice',
        label: 'Voice / Language',
        value: 'ElevenLabs · Arabic + English (verify quality)',
        placeholder: 'Voice name',
        help: 'Test Arabic voice and recognition quality before using with clients.',
      },
      {
        key: 'greeting',
        label: 'Opening Line',
        value: 'Hello, this is the Almahy Law AI assistant calling to arrange your meeting.',
        placeholder: 'First message',
      },
    ],
    webhookEndpoint: 'https://gateway.almahy.ae/v1/webhooks/phone-agent',
    securityPolicy:
      'Agent discloses it is an AI assistant, only discusses scheduling, and hands the call to a human for legal questions. Recording and summaries follow your client consent policy.',
    samplePayload: `{
  "agent_id": "agent-phone-scheduler-ar-en",
  "call": { "to": "+97150XXXXXXX", "purpose": "confirm_meeting" },
  "case_ref": "ALM-AUH-2026-084"
}`,
  },
  {
    id: 'sheets',
    name: 'Google Sheets',
    category: 'Cases, Tasks & Finance',
    description: 'Synchronizes approved case updates, court deadlines, lawyer tasks, and finance invoice sheets.',
    status: 'connected',
    latencyMs: 68,
    lastSync: 'Just now',
    enforceHumanGate: true,
    fields: [
      {
        key: 'caseSheetId',
        label: 'Master Case Registry Spreadsheet ID',
        value: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
        placeholder: 'Google Spreadsheet ID',
        help: 'Found in the URL: /spreadsheets/d/{SPREADSHEET_ID}/edit',
      },
      {
        key: 'tasksTab',
        label: 'Cases & Deadlines Sheet Tab',
        value: 'Cases_Deadlines_2026',
        placeholder: 'e.g. Cases_Deadlines_2026',
      },
      {
        key: 'financeTab',
        label: 'Finance & Invoices Sheet Tab',
        value: 'Finance_Invoices_2026',
        placeholder: 'e.g. Finance_Invoices_2026',
      },
      {
        key: 'serviceAccount',
        label: 'Service Account Email',
        value: 'almahy-gateway@almahy-legal.iam.gserviceaccount.com',
        placeholder: 'service-account@project.iam.gserviceaccount.com',
      },
      {
        key: 'privateKey',
        label: 'Service Account Private Key',
        value: '-----BEGIN PRIVATE KEY-----MIIEvgIBADANBgkqhkiG9w0BAQ...',
        secret: true,
        placeholder: 'Paste JSON private_key',
      },
    ],
    webhookEndpoint: 'https://gateway.almahy.ae/v1/connectors/google-sheets/sync',
    securityPolicy:
      'Relevance AI has zero direct write access to Google Sheets. Only human-approved payloads with a signed Gateway token can append or update rows.',
    samplePayload: `{
  "connector": "google_sheets",
  "spreadsheetId": "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms",
  "range": "Cases_Deadlines_2026!A:G",
  "values": [["ALM-DXB-2026-118", "File supplemental memo", "Adv. Tariq", "2026-12-08", "APPROVED"]],
  "gateway_approval_id": "APR-041"
}`,
  },
  {
    id: 'drive',
    name: 'Google Drive',
    category: 'Case Documents & RAG Vault',
    description: 'Stores approved Zoom summaries, case exhibits, and syncs approved UAE legal policies to AI Training.',
    status: 'connected',
    latencyMs: 74,
    lastSync: '3 mins ago',
    enforceHumanGate: true,
    fields: [
      {
        key: 'rootFolderId',
        label: 'Root Case Documents Folder ID',
        value: '0BwwA4oUTeiV1TGRPeTVjaWRDY1E',
        placeholder: 'Google Drive Folder ID',
        help: 'Parent folder containing per-case subfolders (e.g. ALM-DXB-2026-118)',
      },
      {
        key: 'zoomArchiveFolderId',
        label: 'Zoom Summaries Archive Folder ID',
        value: '1mK9pL2vQx8nR4tYwZ7cB5hJ0dF3gA',
        placeholder: 'Drive Folder ID for approved summaries',
      },
      {
        key: 'ragKnowledgeFolderId',
        label: 'AI Training / Approved Policies Folder ID',
        value: '1pQ7rS9tU2vW4xY6zA8bC0dE3fG5hI',
        placeholder: 'Drive Folder ID synced to Relevance AI KB',
      },
      {
        key: 'sharedDriveId',
        label: 'Shared Drive ID (UAE Legal Vault)',
        value: '0AJ9xLmPqRsTuVwXyZ',
        placeholder: 'Shared Drive ID',
      },
      {
        key: 'oauthScope',
        label: 'Granted OAuth Scopes',
        value: 'drive.file, drive.readonly (RAG)',
        placeholder: 'drive.file',
      },
    ],
    webhookEndpoint: 'https://gateway.almahy.ae/v1/connectors/google-drive/archive',
    securityPolicy:
      'Enforces per-case folder isolation. Only approved summary PDFs are archived to client folders; privileged internal folders are excluded from AI indexing.',
    samplePayload: `{
  "connector": "google_drive",
  "action": "files.create",
  "parents": ["0BwwA4oUTeiV1TGRPeTVjaWRDY1E"],
  "name": "ALM-DXB-2026-118_Zoom_Summary_2026-12-01.pdf",
  "mimeType": "application/pdf",
  "gateway_approval_id": "APR-041"
}`,
  },
];
