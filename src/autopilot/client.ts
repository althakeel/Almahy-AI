import { getSessionPassword } from '../auth';
import type { TrainingData } from '../training/store';
import type {
  ActivityEntry,
  AutopilotStatus,
  CheckResult,
  ClientBook,
  ClientRecord,
  ConnectionField,
  Conversation,
  ConversationSummary,
  MeetingDraft,
  MeetingDraftResult,
  MeetingInfo,
  MeetingRecord,
  RelevanceTest,
  TrainingFile,
} from './types';

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'x-dashboard-pass': getSessionPassword(),
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new Error('The server did not answer. Check your connection.');
  }
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (r.status === 401) throw new Error('Your session expired. Sign out and sign in again.');
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status}).`);
  return j;
}

const conv = (id: string) => `/api/autopilot/conversations/${encodeURIComponent(id)}`;
const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

export const autopilotApi = {
  status: () => call<AutopilotStatus>('/api/autopilot/status'),
  getTraining: () => call<TrainingFile>('/api/autopilot/training'),
  putTraining: (data: TrainingData, baseVersion: number) =>
    call<TrainingFile>('/api/autopilot/training', {
      method: 'PUT',
      body: JSON.stringify({ data, baseVersion }),
    }),
  conversations: () =>
    call<{ conversations: ConversationSummary[] }>('/api/autopilot/conversations').then((r) => r.conversations),
  conversation: (id: string) => call<Conversation>(conv(id)),
  reply: (id: string, text: string, learn: boolean) =>
    call<{ conversation: Conversation; learned: { saved: boolean; reason?: string } }>(
      `${conv(id)}/reply`,
      post({ text, learn })
    ),
  sendFile: async (id: string, file: File, caption: string) => {
    const r = await fetch(`${conv(id)}/file`, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'x-dashboard-pass': getSessionPassword(),
        'x-file-name': encodeURIComponent(file.name),
        'x-caption': encodeURIComponent(caption),
      },
      body: file,
    });
    const j = (await r.json().catch(() => ({}))) as Conversation & { error?: string };
    if (r.status === 401) throw new Error('Your session expired. Sign out and sign in again.');
    if (!r.ok) throw new Error(j.error || 'Could not send that file.');
    return j;
  },
  file: async (fileId: string) => {
    const r = await fetch(`/api/autopilot/files/${encodeURIComponent(fileId)}`, {
      headers: { 'x-dashboard-pass': getSessionPassword() },
    });
    if (!r.ok) throw new Error('Could not open that file.');
    return r.blob();
  },
  setMode: (id: string, mode: 'ai' | 'staff') => call<Conversation>(`${conv(id)}/mode`, post({ mode })),
  startZoom: (id: string, startAt: string | null, ai?: boolean) => call<Conversation>(`${conv(id)}/zoom`, post({ startAt, ai })),
  decideCall: (id: string, decision: 'approve' | 'decline') =>
    call<Conversation>(`${conv(id)}/approval`, post({ decision })),
  markSeen: (id: string) => call<{ ok: boolean }>(`${conv(id)}/seen`, post({})),
  remove: (id: string) => call<{ ok: boolean }>(conv(id), { method: 'DELETE' }),
  meetings: () => call<{ meetings: MeetingInfo[] }>('/api/autopilot/meetings').then((r) => r.meetings),
  planMeeting: (text: string, draft?: MeetingDraft) =>
    call<MeetingDraftResult>('/api/autopilot/meetings/plan', post({ text, draft })),
  createMeeting: (draft: MeetingDraft, sendWhatsApp: boolean, ai?: boolean) =>
    call<{ meeting: MeetingInfo; sent: boolean; problem?: string }>('/api/autopilot/meetings', post({ draft, sendWhatsApp, ai })),
  meetingTranscript: (convId: string, zoomMeetingId: string) =>
    call<{ record: MeetingRecord }>('/api/autopilot/meetings/transcript', post({ convId, zoomMeetingId })).then((r) => r.record),
  addReceptionist: (convId: string) =>
    call<{ meetings: MeetingInfo[] }>('/api/autopilot/meetings/receptionist', post({ convId })).then((r) => r.meetings),
  activity: () => call<{ activity: ActivityEntry[] }>('/api/autopilot/activity').then((r) => r.activity),
  simulate: (text: string, routeId?: string, phone?: string) =>
    call<Conversation>('/api/autopilot/simulate', post({ text, routeId, phone, name: 'Test client' })),
  check: () => call<{ results: CheckResult[] }>('/api/autopilot/check', post({})).then((r) => r.results),
  clients: () => call<ClientBook>('/api/clients'),
  importClients: (clients: ClientRecord[], source: string) =>
    call<ClientBook>('/api/clients', { method: 'PUT', body: JSON.stringify({ clients, source }) }),
};

export const connectionsApi = {
  list: () => call<{ fields: ConnectionField[] }>('/api/connections').then((r) => r.fields),
  save: (values: Record<string, string | null>) =>
    call<{ fields: ConnectionField[] }>('/api/connections', {
      method: 'PUT',
      body: JSON.stringify({ values }),
    }).then((r) => r.fields),
  testGoogle: () =>
    call<{ results: CheckResult[] }>('/api/connections/google/test', post({})).then((r) => r.results),
  googleTraining: () =>
    call<{
      qas: { question: string; answer: string; lang: 'EN' | 'AR'; category: string; aliases: string[] }[];
    }>('/api/connections/google/training', post({})).then((r) => r.qas),
  googleSamples: () => call<{ added: string[]; skipped: string[] }>('/api/connections/google/samples', post({})),
  testRelevance: () => call<RelevanceTest>('/api/connections/relevance/test', post({})),
  pushRelevance: (agentId?: string) =>
    call<{ agentId: string; agentUrl: string; created: boolean; lastSync: RelevanceTest['lastSync'] }>(
      '/api/connections/relevance/push',
      post(agentId === undefined ? {} : { agentId })
    ),
  testZoom: () => call<{ ok: boolean; detail: string }>('/api/connections/zoom/test', post({})),
  testGreenApi: () => call<{ ok: boolean; detail: string }>('/api/connections/greenapi/test', post({})),
  zoomTestMeeting: () => call<{ joinUrl: string; id: string }>('/api/connections/zoom/test-meeting', post({})),
  testMongo: () => call<{ ok: boolean; detail: string }>('/api/connections/mongo/test', post({})),
  testRecall: () => call<{ ok: boolean; detail: string }>('/api/connections/recall/test', post({})),
  testImageKit: () => call<{ ok: boolean; detail: string }>('/api/connections/imagekit/test', post({})),
  tryReceptionist: () => call<{ joinUrl: string; botId: string }>('/api/connections/recall/try', post({})),
};
