import type { DecisionKind, Lang, TrainingData } from '../training/store';

/** Shapes shared by the autopilot server and the dashboard. */

export type MessageAuthor = 'client' | 'ai' | 'staff' | 'system';

export interface ConvMedia {
  /** Id of the saved file, fetched through the dashboard. */
  id: string;
  kind: 'image' | 'video' | 'pdf';
  name: string;
  mime: string;
  size: number;
  /** ImageKit file, used when the local copy is no longer on the server. */
  imagekitFileId?: string;
  imagekitPath?: string;
}

export interface ConvMessage {
  id: string;
  from: MessageAuthor;
  text: string;
  at: string;
  /** For AI replies: which kind of decision produced it. */
  kind?: DecisionKind;
  /** Short note for staff, e.g. "Booked via Zoom" or "Not sent: WhatsApp not connected". */
  note?: string;
  /** False when sending to WhatsApp failed or was skipped. */
  delivered?: boolean;
  /** A photo, video or PDF sent or received on this chat. */
  media?: ConvMedia;
}

/** A booked Zoom call, as shown on the Meetings page. */
export interface MeetingInfo {
  convId: string;
  clientName: string;
  clientPhone: string;
  staffName: string;
  start: string;
  end: string;
  joinUrl: string;
  zoomMeetingId: string;
  /** By the clock: before, during, or after the booked time. */
  phase: 'upcoming' | 'live' | 'ended';
  /** The AI receptionist, when one was sent to this call. */
  ai?: { code: string; label: string; detail?: string };
  summary?: 'pending' | 'done' | 'none';
  record?: MeetingRecord;
  /** An earlier meeting of this client, replaced by a newer one. */
  past?: boolean;
  /** The call was recorded, so a transcript can be shown or made. */
  recorded?: boolean;
  /** Link for the firm's own people, so the AI knows who is from the team. */
  teamUrl?: string;
  title?: string;
  agenda?: string;
  notes?: string;
}

/** What was said in a Zoom meeting. */
export interface MeetingRecord {
  status: 'pending' | 'done' | 'none';
  /** Notes written by the AI from the transcript. */
  notes?: string;
  /** One line per turn: "Name: what they said". */
  transcript?: string;
  checkedAt?: string;
  /** When staff asked for this transcript. */
  requested?: string;
  /** The transcript is kept in MongoDB. */
  stored?: 'mongo';
}

export interface PastMeeting {
  zoomMeetingId: string;
  start: string;
  end: string;
  joinUrl: string;
  botId?: string;
  brief?: { title: string; agenda: string; notes: string };
  record?: MeetingRecord;
}

/** A Zoom meeting the AI prepared from what staff typed. Staff check it before it is created. */
export interface MeetingDraft {
  /** Existing WhatsApp chat of this client, or '' for a new client. */
  convId: string;
  clientName: string;
  /** Digits with country code, or '' when there is no WhatsApp number. */
  clientPhone: string;
  title: string;
  /** What the meeting is about. Saved in Zoom. */
  agenda: string;
  /** Background on the client for the team only. */
  notes: string;
  /** UAE time, "2026-12-29T15:00", or '' when no time was given. */
  start: string;
  minutes: number;
  staffId: string;
  lang: Lang;
}

export interface MeetingDraftResult {
  draft: MeetingDraft;
  /** What the AI understood, and anything it still needs. */
  message: string;
}

export interface Slot {
  start: string;
  end: string;
  label: string;
}

/** One client from the firm's records. Kept on the server and shown only to staff. */
export interface ClientRecord {
  code: string;
  kind: 'person' | 'company';
  name: string;
  nameEn?: string;
  phones: string[];
  emails: string[];
  /** Emirates ID, passport, trade licence or tax number. */
  ids: string[];
  /** Other names this client is known by, such as a company's manager. */
  aliases: string[];
  /** Remaining details, labelled as in the spreadsheet. */
  details: Record<string, string>;
  notes?: string;
  files: ClientFile[];
}

export interface ClientFile {
  ref: string;
  kind: string;
  subject: string;
  details: Record<string, string>;
}

export interface ClientBook {
  updatedAt: string;
  source: string;
  clients: ClientRecord[];
}

export interface ClientCheck {
  status: 'name' | 'proof' | 'verified' | 'failed';
  at: string;
  lang: Lang;
  /** What the client asked for before verification started. */
  question?: string;
  /** The name they gave while verification is in progress. */
  given?: string;
  tries: number;
  code?: string;
  /** Registered name, for staff. */
  label?: string;
}

export type ConvStatus = 'ai' | 'needs_staff' | 'staff' | 'booked';

/** A Zoom call waiting for the lawyer to accept before the link is created. */
export interface LawyerApproval {
  /** Short number in the WhatsApp request, so the lawyer's "YES 1234" matches the right client. */
  code: string;
  slot: Slot;
  instant: boolean;
  afterHours: boolean;
  askedAt: string;
  /** With no answer by then, the AI receptionist takes the call instead. */
  expiresAt: string;
}

export interface Conversation {
  id: string;
  clientPhone: string;
  clientName: string;
  /** WhatsApp phone number ID the client wrote to. */
  lineId: string;
  lineLabel: string;
  staffName: string;
  staffRole: string;
  staffPhone?: string;
  calendarId?: string;
  /** 'ai': autopilot replies. 'staff': a person took over, autopilot stays quiet. */
  mode: 'ai' | 'staff';
  status: ConvStatus;
  lang: Lang;
  unread: number;
  lastAt: string;
  createdAt: string;
  messages: ConvMessage[];
  pendingSlots?: Slot[];
  pendingSince?: string;
  /** What the client said the matter is about, collected before a call is arranged. */
  caseDetails?: string;
  /** We asked for the case details; the next message is the answer. `instant`: they wanted to talk now. */
  awaitingDetails?: { instant: boolean; at: string };
  approval?: LawyerApproval;
  /** The booked Zoom meeting, so its AI summary can be fetched once the call is over. */
  zoomMeetingId?: string;
  zoomMeetingUuid?: string;
  meetingEndsAt?: string;
  meetingSummary?: 'pending' | 'done' | 'none';
  /** Recall.ai bot booked to join the call as the AI receptionist. */
  recallBotId?: string;
  /** The bot that already greeted the client. */
  recallGreeted?: string;
  meetingRecord?: MeetingRecord;
  meetingHistory?: PastMeeting[];
  /** Team members who opened the team link for the current meeting. */
  meetingTeam?: { name: string; at: string; told?: boolean; zoomName?: string }[];
  /** People currently in the Zoom call with the AI receptionist. */
  meetingPeople?: { pid: string; name: string; team?: boolean }[];
  /** The AI has handed the call to the team and is staying quiet. */
  meetingHandedOver?: boolean;
  /** Whether this person was checked against the firm's confidential client records. */
  clientCheck?: ClientCheck;
  meetingStartsAt?: string;
  zoomJoinUrl?: string;
  summaryCheckedAt?: string;
  /** Details of a meeting created from the Meetings page. */
  meetingBrief?: { title: string; agenda: string; notes: string };
  /** Recent WhatsApp message IDs, so a repeated webhook is not answered twice. */
  seenIds: string[];
  /** True for chats created from the dashboard simulator. Nothing is sent to WhatsApp. */
  test?: boolean;
  /** 'relevance': answered by the Relevance AI agent and copied here read-only. */
  source?: 'relevance';
  externalUrl?: string;
  /** Change marker of the source chat; the copy is refreshed when it differs. */
  externalUpdatedAt?: string;
}

export type ConversationSummary = Omit<Conversation, 'messages' | 'seenIds' | 'pendingSlots' | 'meetingRecord' | 'meetingHistory'> & {
  lastText: string;
  lastFrom: MessageAuthor;
  /** False when the last staff or AI message was not delivered to WhatsApp. */
  lastDelivered?: boolean;
  /** Whether the assigned lawyer's last WhatsApp alert was delivered. */
  staffAlert?: 'sent' | 'missed';
};

/** Messages pushed to the dashboard over the live WebSocket. */
export type LiveEvent =
  | { type: 'ready' }
  | { type: 'conversations'; conversations: ConversationSummary[] }
  | { type: 'conversation'; id: string; conversation: Conversation | null }
  | { type: 'changed'; name: 'activity' | 'training' };

export interface ActivityEntry {
  id: string;
  at: string;
  level: 'info' | 'success' | 'warning' | 'error';
  text: string;
  convId?: string;
}

/** Training as published to the server. `version` goes up on every save, including answers learned from staff. */
export interface TrainingFile {
  version: number;
  updatedAt: string;
  data: TrainingData | null;
}

/** A key on the Connections page. Secret values never leave the server; `preview` shows only the last characters. */
export interface ConnectionField {
  key: string;
  set: boolean;
  source: 'dashboard' | 'server' | '';
  preview: string;
}

export interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

export interface RelevanceTest {
  ok: boolean;
  detail: string;
  agents: { id: string; name: string }[];
  agentId: string;
  agentUrl?: string;
  lastSync: { at: string; ok: boolean; detail: string } | null;
}

export interface AutopilotStatus {
  serverTime: string;
  enabled: boolean;
  trainingVersion: number;
  trainingUpdatedAt?: string;
  ai: { openai: boolean; gemini: boolean; relevance: boolean; provider: string };
  /** Relevance key saved and an agent chosen: WhatsApp and Google Calendar run through the accounts connected in Relevance. */
  relevanceAgent: boolean;
  whatsapp: {
    token: boolean;
    verifyToken: boolean;
    appSecret: boolean;
    staffTemplate: boolean;
    /** Green API keys saved: WhatsApp is answered by this dashboard within seconds. */
    greenApi: boolean;
    lines: { label: string; phoneNumberId: string }[];
  };
  google: boolean;
  sheet: boolean;
  zoom: boolean;
  /** Recall.ai key saved: the AI receptionist can join Zoom calls. */
  recall: boolean;
  /** ImageKit keys saved: WhatsApp photos, videos and PDFs are stored there. */
  imagekit: boolean;
  publicUrl: string;
  webhookUrl: string;
  counts: { conversations: number; needsStaff: number; aiHandled: number; booked: number; today: number };
}
