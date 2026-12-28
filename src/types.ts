export type NavPage =
  | 'overview'
  | 'inbox'
  | 'meetings'
  | 'clients'
  | 'autopilot'
  | 'approvals'
  | 'workflows'
  | 'training'
  | 'architecture'
  | 'integrations'
  | 'audit';

export interface NavOpts {
  integrationId?: 'relevance' | 'whatsapp' | 'zoom' | 'calendar' | 'phone' | 'sheets' | 'drive';
  trainingTab?: 'teach' | 'test' | 'review' | 'export';
  inboxFilter?: 'all' | 'needs_staff' | 'ai' | 'staff' | 'booked' | 'test';
}

export type EnvironmentMode = 'sandbox' | 'production';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ApprovalItem {
  id: string;
  source: 'WhatsApp API' | 'Zoom Companion' | 'Finance Gateway';
  caseRef: string;
  clientName: string;
  language: 'EN' | 'AR' | 'AR / EN';
  owner: string;
  timestamp: string;
  summary: string;
  proposedAction: string;
  draftContent: string;
  destination: string;
  status: ApprovalStatus;
}

export interface AuditEntry {
  id: string;
  time: string;
  actor: string;
  caseRef: string;
  action: string;
  target: string;
  outcome: 'Approved' | 'Blocked' | 'Logged' | 'Verified';
}

export interface IntegrationField {
  key: string;
  label: string;
  value: string;
  secret?: boolean;
  placeholder: string;
  help?: string;
}

export interface IntegrationConfig {
  id: 'relevance' | 'whatsapp' | 'zoom' | 'calendar' | 'phone' | 'sheets' | 'drive';
  name: string;
  category: string;
  description: string;
  status: 'connected' | 'sandbox' | 'disconnected';
  latencyMs: number;
  lastSync: string;
  enforceHumanGate: boolean;
  fields: IntegrationField[];
  webhookEndpoint: string;
  securityPolicy: string;
  samplePayload: string;
}
