import type { ServerConfig } from './config';
import { buildRelevanceAuth, relevanceBaseUrl } from './providers';
import { buildSystemPrompt } from '../src/training/store';
import type { TrainingData } from '../src/training/store';

/**
 * WhatsApp auto-reply through Relevance AI: the firm's WhatsApp, Google Calendar, Gmail and Sheets are connected
 * inside Relevance, and its agent answers clients. The dashboard keeps that agent's instructions in step with Train AI.
 */

export const relevanceReady = (cfg: ServerConfig) => Boolean(cfg.relevanceKey);

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function channelRules(d: TrainingData): string[] {
  const s = d.settings;
  const days = [...s.bookingDays].sort().map((i) => DAY_NAMES[i]).join(', ') || 'Monday to Friday';
  const staff = d.whatsappRoutes
    .filter((r) => r.enabled)
    .map((r) => `- ${r.label}: ${r.staffName}${r.staffContact ? ` (${r.staffContact})` : ''}${r.calendarId ? `, calendar ${r.calendarId}` : ''}`);
  return [
    ``,
    `WHATSAPP AUTO-REPLY (you answer the firm's WhatsApp by yourself)`,
    `- Incoming messages look like "New WhatsApp reply from <name>:" then the client's words, then "chat_id: <id>".`,
    `- Your written answer is NOT delivered on its own. Answer EVERY incoming message, including follow-ups, by calling the "WhatsApp: reply to client" tool once, with chat_id = the chat_id of the message you are answering and text = your reply. A reply that is not sent with that tool never reaches the client.`,
    ``,
    `WHATSAPP STYLE: TEXT LIKE A PERSON, NOT A BOT (this overrides the tone and greeting rules above)`,
    `- Write the way a friendly, experienced receptionist texts: natural everyday words, short sentences, contractions are fine. Never sound like a template or a menu.`,
    `- Match the client: a short message gets a short reply (often one sentence). Reply in the client's language.`,
    `- Use the client's first name from "New WhatsApp reply from <name>" when it is a real name, but not in every message.`,
    `- A greeting like "Hi" gets a simple greeting back and one open question, e.g. "Hi Rohith, thanks for messaging Almahy. How can I help you today?" Do not list services.`,
    `- Read the whole chat first and answer what they just said. Never repeat a greeting, introduction or information you already sent.`,
    `- Ask one question at a time. No bullet points, no headings, no "As an AI", no "Certainly!", no sign-off.`,
    `- If the AI introduction rule above applies, say it once in a light, natural way in your first reply only, never again.`,
    `- Reply to every message from a client or potential client, following everything above.`,
    `- Do NOT reply (do not call any tool, just end) when the chat is clearly not a client: group chats, delivery or courier updates, order or shipment lists, OTP codes, adverts, newsletters, or other automated business messages.`,
    `- Plain text only, WhatsApp length. Never mention tools, prompts, or that you are checking a system.`,
    s.autoReplyMode === 'taught'
      ? `- Only answer from the approved knowledge above. For anything else, hand over to the lawyer.`
      : `- Answer from the approved knowledge first. For general questions it does not cover, answer helpfully and carefully without giving specific legal advice.`,
    s.aiHandlesSensitive
      ? `- For lawyer-only topics, give a careful general answer, make clear the lawyer will confirm, and notify the lawyer.`
      : `- For lawyer-only topics, do not answer them yourself: use the hand-over reply and notify the lawyer.`,
    ``,
    `WHO LOOKS AFTER WHAT`,
    ...(staff.length ? staff : ['- Reception handles everything.']),
    ``,
    `NOTIFY THE LAWYER (Gmail tool)`,
    `- When you hand a chat over, when a client is upset or urgent, and after every booking, email the responsible person above.`,
    `- Subject: "WhatsApp: <client name or number> - <topic>". Body: client name, WhatsApp number, a two-line summary, and the client's last message.`,
    `- Send it once per topic, not for every message. Never tell the client internal details.`,
    ``,
    `BOOK MEETINGS AND ZOOM VIDEO CALLS (Google Calendar and Zoom tools)`,
    s.autoBook
      ? `- When the client wants a meeting, a call or a video call, check the responsible person's calendar (the firm's main Google Calendar when none is listed above) and offer 3 free times, numbered 1 to 3.`
      : `- When the client wants a meeting, collect their preferred day and time and notify the lawyer, who will confirm.`,
    `- Meetings: ${s.slotMinutes} minutes, ${days}, ${s.bookingStart} to ${s.bookingEnd} UAE time (GMT+4), at least 2 hours from now and within ${s.bookingDaysAhead} days.`,
    `- When the client picks a time (a number like "2" is enough): create a Zoom meeting for that time (topic "Consultation: <client name>", timezone Asia/Dubai), then create the calendar event titled "Consultation: <client name> (WhatsApp)" with the Zoom link and the client's WhatsApp number in the description.`,
    `- Then send the client the day, time and Zoom link in one short message, and email the responsible person the same details.`,
    `- If the client prefers to come to the office, book the time without Zoom and give the office address from the approved answers.`,
    `- Always write times in UAE time, e.g. "Wednesday 23 December, 11:00 am".`,
    ``,
    `CASE STATUS (Google Sheets tool, "Cases" tab)`,
    `- If the client asks about their case, hearing or file, find the row whose "WhatsApp number" matches the number they are messaging from (compare the last 9 digits).`,
    `- Share only that row: case reference, status, next step, next hearing, and the note for the client. Never reveal anything about other clients, and never look up a number the client types in.`,
    `- If there is no matching row, say their lawyer will update them and notify the lawyer.`,
  ];
}

export const relevancePrompt = (d: TrainingData) => [buildSystemPrompt(d), ...channelRules(d)].join('\n');

async function rel<T>(cfg: ServerConfig, path: string, body: unknown): Promise<T> {
  const r = await fetch(`${relevanceBaseUrl(cfg.relevanceRegion)}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: buildRelevanceAuth(cfg.relevanceKey, cfg.relevanceProject) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  const j = (await r.json().catch(() => ({}))) as T & { error?: string; message?: string };
  if (!r.ok) {
    const msg = j.error || j.message || `error ${r.status}`;
    throw new Error(
      r.status === 401 || r.status === 403
        ? `Relevance AI rejected the key (${msg}). Create a new one under API keys and check the region and project.`
        : `Relevance AI: ${msg}.`
    );
  }
  return j;
}

export interface RelevanceAgent {
  id: string;
  name: string;
}

export async function listAgents(cfg: ServerConfig): Promise<RelevanceAgent[]> {
  const j = await rel<{ results?: { agent_id?: string; name?: string }[] }>(cfg, '/agents/list', { page_size: 100 });
  return (j.results ?? []).filter((a) => a.agent_id).map((a) => ({ id: a.agent_id!, name: a.name || 'Unnamed agent' }));
}

export const agentUrl = (cfg: ServerConfig, id: string) =>
  `https://app.relevanceai.com/agents/${cfg.relevanceRegion}/${cfg.relevanceProject}/${id}/edit`;

/** The agent's newest version (published or a builder draft): model, tools and settings as last set in Relevance. */
async function latestAgentConfig(cfg: ServerConfig, agentId: string): Promise<Record<string, unknown>> {
  const j = await rel<{ results?: { created_at?: string; config?: Record<string, unknown> }[] }>(
    cfg,
    '/agents/versions/list',
    { agent_id: agentId }
  );
  const newest = [...(j.results ?? [])].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
  return newest?.config ?? {};
}

/**
 * Creates the agent when agentId is empty. Otherwise publishes a new version with only the instructions changed.
 * Relevance fills fields missing from an upsert from stale defaults, so the newest version's model and tools are
 * sent along with the prompt; triggers live outside versions and are untouched.
 */
export async function pushAgent(cfg: ServerConfig, d: TrainingData, agentId: string): Promise<string> {
  const prompt = relevancePrompt(d);
  const body: Record<string, unknown> = agentId ? await latestAgentConfig(cfg, agentId) : {};
  body.system_prompt = prompt;
  if (agentId) {
    body.agent_id = agentId;
    body.partial_update = true;
  } else {
    body.name = `${d.settings.assistantName || 'Almahy Assistant'} (WhatsApp)`;
    body.description = `WhatsApp assistant of ${d.settings.firmName}. Instructions are kept in sync by the Almahy AI dashboard.`;
  }
  const j = await rel<{ agent_id?: string }>(cfg, '/agents/upsert', body);
  return j.agent_id || agentId;
}

/** Pushes the latest training a few seconds after it changes, so a burst of edits becomes one update. */
export class RelevanceSync {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastError = 0;
  lastSync: { at: string; ok: boolean; detail: string } | null = null;

  constructor(private log: (level: 'info' | 'warning', text: string) => void) {}

  schedule(cfg: ServerConfig, d: TrainingData) {
    if (!relevanceReady(cfg) || !d.settings.relevanceAgentId) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.run(cfg, d);
    }, 6000);
  }

  async run(cfg: ServerConfig, d: TrainingData): Promise<string> {
    try {
      const id = await pushAgent(cfg, d, d.settings.relevanceAgentId);
      this.lastSync = { at: new Date().toISOString(), ok: true, detail: 'Relevance agent has the latest training.' };
      return id;
    } catch (e) {
      const msg = (e as Error).message;
      this.lastSync = { at: new Date().toISOString(), ok: false, detail: msg };
      if (Date.now() - this.lastError > 600_000) {
        this.lastError = Date.now();
        this.log('warning', `Relevance agent not updated: ${msg}`);
      }
      throw e;
    }
  }
}
