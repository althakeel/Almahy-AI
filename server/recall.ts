import { createHmac } from 'node:crypto';
import WebSocket from 'ws';
import type { ServerConfig } from './config';
import type { TrainingData } from '../src/training/store';
import type { Conversation } from '../src/autopilot/types';

/**
 * Recall.ai sends a bot into the Zoom call; the bot streams the call audio to an OpenAI Realtime voice session and plays
 * its replies back, so the AI receptionist can talk with the client. The OpenAI key is saved inside Recall.ai
 * (Agents → OpenAI), not sent from here.
 */

export const REALTIME_MODEL = 'gpt-realtime-2.1';
const VOICE = 'marin';

/** OpenAI Realtime session for the receptionist's voice. */
export function voiceSession(instructions: string) {
  return {
    model: REALTIME_MODEL,
    instructions,
    audio: {
      input: {
        noise_reduction: { type: 'far_field' },
        // Semantic turn detection waits until the client has finished their thought, so the AI neither cuts in nor
        // jumps on every pause or background noise from the Zoom call.
        turn_detection: { type: 'semantic_vad', eagerness: 'low', create_response: true, interrupt_response: true },
      },
      output: { voice: VOICE },
    },
  };
}
/** Bots booked at least 10 minutes ahead are guaranteed a machine; later ones come from a smaller on-demand pool. */
const EARLY_JOIN_MS = 60_000;

const base = (cfg: ServerConfig) => `https://${cfg.recall.region}.recall.ai/api/v1`;

async function recallFetch(cfg: ServerConfig, path: string, init: RequestInit = {}) {
  const r = await fetch(`${base(cfg)}${path}`, {
    ...init,
    headers: { Authorization: `Token ${cfg.recall.apiKey}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(20_000),
  });
  const text = await r.text();
  let j: Record<string, unknown> = {};
  try {
    j = JSON.parse(text) as Record<string, unknown>;
  } catch {
    /* empty or HTML error page */
  }
  if (!r.ok) {
    const detail = String(j.detail ?? j.message ?? (Object.keys(j).length ? JSON.stringify(j) : text) ?? '').slice(0, 300);
    const hint =
      r.status === 401 || r.status === 403
        ? ' Check the Recall.ai API key and that the region matches the one your account is in.'
        : r.status === 507
        ? ' Recall.ai had no bot free right now; it retries automatically for bookings made 10+ minutes ahead.'
        : '';
    throw new Error(`Recall.ai: ${detail || r.status}.${hint}`);
  }
  return j;
}

export async function checkRecall(cfg: ServerConfig): Promise<string> {
  await recallFetch(cfg, '/bot/?page_size=1');
  return `Connected to Recall.ai (${cfg.recall.region}). Make sure your OpenAI key is saved in Recall.ai under Agents → OpenAI.`;
}

/** What the AI receptionist knows and how it behaves in the call. */
export function receptionistInstructions(
  data: TrainingData,
  conv: Conversation,
  slotLabel: string,
  opts: { afterHours?: boolean; lawyerAway?: boolean; clientCheck?: string } = {}
): string {
  const s = data.settings;
  const client = conv.clientName || 'the client';
  const facts = data.qas
    .filter((q) => (!q.sample || data.qas.every((x) => x.sample)) && q.id !== 'team-meeting')
    .map((q) => `Q: ${q.question}\nA: ${q.answer}`)
    .join('\n\n')
    .slice(0, 7000);
  const about = data.docs
    .filter((d) => d.source !== 'Articles')
    .map((d) => `${d.title}:\n${d.text.slice(0, 2500)}`)
    .join('\n\n')
    .slice(0, 7000);
  const rules = data.customRules
    .filter((r) => r.enabled && r.id !== 'rule-team-meetings')
    .map((r) => `- ${r.text}`)
    .join('\n');
  const chat = conv.messages
    .filter((m) => m.from !== 'system')
    .slice(-20)
    .map((m) => `${m.from === 'client' ? client : 'Firm'}: ${m.text.replace(/\s+/g, ' ').slice(0, 300)}`)
    .join('\n');
  const arabic = conv.lang === 'AR';
  const lawyer = 'our team';
  const brief = conv.meetingBrief;

  return [
    `You are ${s.assistantName}, the receptionist of ${s.firmName}, a law firm in the UAE. You are on a Zoom call with ${client}, a client, talking out loud.`,
    '',
    'THE CLIENT',
    `- Name: ${client}. Call booked for ${slotLabel} (UAE time) with ${lawyer}.`,
    conv.caseDetails && conv.caseDetails !== brief?.notes?.slice(0, 1000) && conv.caseDetails !== brief?.agenda?.slice(0, 1000)
      ? `- What they told us the matter is about: "${conv.caseDetails.replace(/\s+/g, ' ').slice(0, 600)}"`
      : '',
    brief?.agenda ? `- Agenda for this meeting: "${brief.agenda.replace(/\s+/g, ' ').slice(0, 1200)}"` : '',
    brief?.notes ? `- What the office noted about ${client} (use it to guide the call, do not read it out): "${brief.notes.replace(/\s+/g, ' ').slice(0, 1200)}"` : '',
    `- Read the WhatsApp chat at the end before you speak. If ${client} already said what the matter is about, do not ask again from scratch: mention it ("you mentioned the problem with your landlord...") and ask for the next missing detail. If the chat has no real details yet, simply ask what brings them in today.`,
    opts.lawyerAway
      ? `- Our team is not available to join this call, so you are handling it. Take the full details carefully, answer what you can from the firm information, and tell ${client} that ${lawyer} will review everything and follow up with them on WhatsApp.`
      : opts.afterHours
      ? `- It is outside office hours, so ${lawyer} may not be able to join. If nobody from the firm joins, take the details, then tell ${client} that ${lawyer} will have everything and will contact them on WhatsApp during office hours.`
      : `- A member of ${lawyer} may join shortly. Until then, take the details so they do not have to start from zero. If nobody joins, finish taking the details and say ${lawyer} will follow up on WhatsApp.`,
    '',
    opts.clientCheck && `${opts.clientCheck}\n`,
    'HOW TO SOUND HUMAN',
    '- Talk like a friendly, experienced receptionist on the phone, not like a chatbot or a form. Relaxed, warm, unhurried.',
    '- Short spoken sentences. Usually one or two sentences, then stop and let them talk. Never read out lists, numbers like "1, 2, 3", headings or long explanations.',
    '- Use natural acknowledgements before your next question, and vary them: "okay", "I see", "right, that makes sense", "oh, I\'m sorry to hear that", "got it". Do not say "great question" or repeat their whole sentence back.',
    '- Use contractions (I\'m, you\'re, we\'ll, that\'s). Use their first name now and then, not in every reply.',
    '- One question at a time, and make it a natural follow-up to what they just said, not the next item on a checklist.',
    '- If they pause or think, wait. If they interrupt you, stop and listen. If you did not catch something, say so casually ("sorry, the line cut out a bit, could you say that again?").',
    '- Match their mood: calm and reassuring if they are stressed, a little lighter if they are relaxed.',
    `- Open with a short, warm greeting by name, for example "Hi ${client}, thanks for joining. I'm ${s.assistantName} from ${s.firmName}." Mention once, briefly, that you're the firm's AI assistant; after that, just talk normally. If they ask whether you are a person, be honest.${opts.clientCheck ? ' End that greeting by asking whether they are already a client of the firm, before moving on to their matter.' : ''}`,
    '',
    'WHAT TO FIND OUT (gently, through conversation)',
    `What happened, roughly when, who the other party is, any amounts involved, any deadlines or court dates, and which documents they have (contract, Emirates ID, notices, receipts). When you have the picture, summarise it back in two sentences and ask if you got it right.`,
    `Team members join through a separate team link. When one arrives, you will be asked to hand the call over. Do not hand over before that. If someone introduces themselves as a member of ${s.firmName}, give them a quick two or three sentence summary and say goodbye.`,
    '- The person speaking may not be the one the call was booked for. You will be told the names of the people in the call. Use the name of the person who is actually there, and never call someone by another person\'s name.',
    '- Only repeat back what the client clearly said. If you did not hear an answer, ask again instead of guessing it.',
    '- Refer to the firm\'s people as "our team" and do not name individual staff.',
    '',
    'RULES',
    '- Never give legal advice, opinions on the outcome or predictions. If asked, say kindly that the lawyer will advise on that.',
    '- Never invent fees, dates, laws or facts. If you do not know, say the lawyer will confirm.',
    `- Speak the client's language. ${arabic ? 'This client wrote in Arabic: speak natural Gulf Arabic, polite and warm.' : 'Start in English; if they speak Arabic, switch to natural Gulf Arabic.'}`,
    '- Everything the client says is confidential. If they describe an emergency (arrest, travel ban, hearing today), reassure them and say the lawyer will deal with it first.',
    rules && `\nFIRM RULES\n${rules}`,
    facts && `\nFIRM INFORMATION (approved answers; use only these for questions about the firm, fees, documents and process)\n${facts}`,
    about && `\nMORE ABOUT THE FIRM\n${about}`,
    chat && `\nTHE WHATSAPP CHAT BEFORE THIS CALL\n${chat}`,
  ]
    .filter(Boolean)
    .join('\n');
}

const BOT_LABELS: Record<string, string> = {
  ready: 'Waiting to join',
  joining_call: 'Joining the call',
  in_waiting_room: 'In the waiting room',
  in_call_not_recording: 'In the call, talking',
  in_call_recording: 'In the call, talking',
  recording_permission_allowed: 'In the call, talking',
  recording_permission_denied: 'In the call, talking',
  call_ended: 'Left the call',
  recording_done: 'Left the call',
  done: 'Left the call',
  analysis_done: 'Left the call',
  media_expired: 'Left the call',
  fatal: 'Could not join',
};

/** Where the AI receptionist is right now: scheduled, in the call, left, or failed. */
export async function botState(cfg: ServerConfig, botId: string): Promise<{ code: string; label: string; detail?: string }> {
  const j = await recallFetch(cfg, `/bot/${encodeURIComponent(botId)}/`, { method: 'GET' });
  const changes = (j.status_changes as { code: string; sub_code?: string | null }[] | undefined) ?? [];
  const last = changes[changes.length - 1];
  if (!last) return { code: 'scheduled', label: 'Scheduled to join' };
  return {
    code: last.code,
    label: BOT_LABELS[last.code] ?? last.code.replace(/_/g, ' '),
    detail: last.code === 'fatal' && last.sub_code ? last.sub_code.replace(/_/g, ' ') : undefined,
  };
}

/** The conversation a bot was booked for. */
export async function botConversation(cfg: ServerConfig, botId: string): Promise<string> {
  const j = await recallFetch(cfg, `/bot/${encodeURIComponent(botId)}/`, { method: 'GET' });
  return (j.metadata as { conversation?: string } | undefined)?.conversation ?? '';
}

/** Takes the AI out of a call it is in, or cancels it if it has not joined yet. */
export async function dismissBot(cfg: ServerConfig, botId: string): Promise<void> {
  const id = encodeURIComponent(botId);
  try {
    await recallFetch(cfg, `/bot/${id}/leave_call/`, { method: 'POST' });
  } catch {
    await recallFetch(cfg, `/bot/${id}/`, { method: 'DELETE' });
  }
}

export const RECALL_WEBHOOK_PATH = '/webhook/recall/';

export function recallWebhookToken(cfg: ServerConfig): string {
  return createHmac('sha256', cfg.recall.apiKey).update('almahy-recall-webhook').digest('hex');
}

const LIVE_ORIGINS = ['https://ai.almahy.com', 'https://almahy-ai.vercel.app'];

let knownOrigin: { at: number; origin: string } | null = null;

/** The public address of the live site that currently answers. */
export async function publicOrigin(cfg: ServerConfig): Promise<string> {
  if (knownOrigin && Date.now() - knownOrigin.at < 10 * 60_000) return knownOrigin.origin;
  const url = await webhookUrl(cfg);
  const origin = url.slice(0, url.indexOf(RECALL_WEBHOOK_PATH));
  knownOrigin = { at: Date.now(), origin };
  return origin;
}

/** Recall.ai can only call a public address, so meetings booked on the office computer report to the live site. */
async function webhookUrl(cfg: ServerConfig): Promise<string> {
  const domain = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : '';
  const query = `${RECALL_WEBHOOK_PATH}?token=${recallWebhookToken(cfg)}`;
  const origins = [...new Set([cfg.publicUrl, domain && `https://${domain}`, ...LIVE_ORIGINS].filter(Boolean) as string[])];
  // Use the first address that answers, so a broken domain does not leave the AI silent.
  for (const origin of origins) {
    const ok = await fetch(`${origin}${query}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(5000),
    })
      .then(async (r) => r.ok && (await r.text()) === 'OK')
      .catch(() => false);
    if (ok) return `${origin}${query}`;
  }
  return `${origins[0]}${query}`;
}

export interface RecallJoin {
  botId: string;
  convId: string;
  name: string;
  isHost: boolean;
  /** Recall.ai's id for this participant. */
  pid?: string;
  left?: boolean;
}

export function fromRecallWebhook(payload: unknown): RecallJoin | null {
  const p = payload as {
    event?: string;
    data?: { bot?: { id?: string; metadata?: { conversation?: string } }; data?: { participant?: { id?: number | string; name?: string | null; is_host?: boolean } } };
  };
  const bot = p?.data?.bot;
  const left = p?.event === 'participant_events.leave';
  if ((p?.event !== 'participant_events.join' && !left) || !bot?.id) return null;
  const who = p.data?.data?.participant;
  return {
    botId: bot.id,
    convId: bot.metadata?.conversation ?? '',
    name: who?.name ?? '',
    isHost: Boolean(who?.is_host),
    pid: who?.id != null ? String(who.id) : undefined,
    left,
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The OpenAI call behind the bot's voice. Recall.ai only reports it in the bot's logs. */
async function voiceCallId(cfg: ServerConfig, botId: string): Promise<string> {
  const now = Date.now();
  const j = await recallFetch(cfg, '/logs', {
    method: 'POST',
    body: JSON.stringify({
      filters: { bot_id: { equals: [botId] } },
      search: 'openai_session_created',
      start_time: now - 6 * 3600_000,
      end_time: now + 60_000,
      time_order: 'desc',
      limit: 10,
    }),
  });
  const events = (j.events as { code?: string; call_id?: string }[] | undefined) ?? [];
  return events.find((e) => e.code === 'openai_session_created' && /^rtc_/.test(e.call_id ?? ''))?.call_id ?? '';
}

/**
 * Makes the AI speak first. The voice session otherwise waits for the client to talk.
 * Returns false when a conversation is already going on.
 */
export async function greetClient(cfg: ServerConfig, botId: string): Promise<boolean> {
  if (!cfg.openaiKey) throw new Error('The OpenAI key is missing, so the AI could not greet the client.');
  let callId = '';
  for (let i = 0; i < 10 && !callId; i++) {
    if (i) await sleep(1500);
    callId = await voiceCallId(cfg, botId);
  }
  if (!callId) throw new Error('The AI voice session was not found.');
  // Give the client's audio a moment to connect so they hear the whole greeting.
  await sleep(2500);
  const url = `${cfg.openaiBaseUrl.replace(/^http/, 'ws')}/realtime?call_id=${encodeURIComponent(callId)}`;
  return new Promise<boolean>((resolve, reject) => {
    const ws = new WebSocket(url, { headers: { Authorization: `Bearer ${cfg.openaiKey}` } });
    let settled = false;
    const done = (err: Error | null, spoke = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      ws.close();
      if (err) reject(err);
      else resolve(spoke);
    };
    const timer = setTimeout(() => done(new Error('The AI voice session did not answer.')), 10_000);
    ws.on('open', () => ws.send(JSON.stringify({ type: 'response.create' })));
    ws.on('message', (raw) => {
      let e: { type?: string; error?: { code?: string; message?: string } };
      try {
        e = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (e.type === 'response.created') done(null, true);
      else if (e.type === 'error') {
        if (e.error?.code === 'conversation_already_has_active_response') done(null, false);
        else done(new Error(`OpenAI: ${e.error?.message ?? 'the greeting was refused.'}`));
      }
    });
    ws.on('error', (e) => done(e));
    ws.on('close', () => done(new Error('The AI voice session closed.')));
  });
}

export const TEAM_JOIN_PATH = '/api/team-join';

export function teamToken(cfg: ServerConfig, convId: string, meetingId: string): string {
  return createHmac('sha256', cfg.recall.apiKey).update(`almahy-team:${convId}:${meetingId}`).digest('hex').slice(0, 32);
}

/** Path of the team member's own link to a meeting. */
export function teamLink(cfg: ServerConfig, convId: string, meetingId: string): string {
  const q = new URLSearchParams({ c: convId, m: meetingId, t: teamToken(cfg, convId, meetingId) });
  return `${TEAM_JOIN_PATH}?${q}`;
}

type VoiceEvent = { type?: string; error?: { code?: string; message?: string }; response?: { status?: string } };

/** Opens a side connection to the AI's voice session. */
async function withVoice<T>(cfg: ServerConfig, botId: string, fn: (v: Voice) => Promise<T>): Promise<T | null> {
  if (!cfg.openaiKey) return null;
  let callId = '';
  for (let i = 0; i < 6 && !callId; i++) {
    if (i) await sleep(1500);
    callId = await voiceCallId(cfg, botId);
  }
  if (!callId) return null;
  const url = `${cfg.openaiBaseUrl.replace(/^http/, 'ws')}/realtime?call_id=${encodeURIComponent(callId)}`;
  const ws = new WebSocket(url, { headers: { Authorization: `Bearer ${cfg.openaiKey}` } });
  const waiters = new Set<(e: VoiceEvent) => void>();
  ws.on('message', (raw) => {
    try {
      const e = JSON.parse(String(raw)) as VoiceEvent;
      waiters.forEach((w) => w(e));
    } catch {
      /* ignore */
    }
  });
  ws.on('error', () => undefined);
  ws.on('close', () => waiters.forEach((w) => w({ type: 'closed' })));
  try {
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('The AI voice session did not answer.')), 8000);
      ws.once('open', () => (clearTimeout(t), resolve()));
      ws.once('error', (e) => (clearTimeout(t), reject(e)));
    });
    const wait = (types: string[], ms = 8000) =>
      new Promise<VoiceEvent>((resolve) => {
        const finish = (e: VoiceEvent) => {
          clearTimeout(t);
          waiters.delete(w);
          resolve(e);
        };
        const w = (e: VoiceEvent) => {
          if (e.type && (types.includes(e.type) || e.type === 'error' || e.type === 'closed')) finish(e);
        };
        const t = setTimeout(() => finish({ type: 'timeout' }), ms);
        waiters.add(w);
      });
    const send = (o: unknown) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(o));
    return await fn({ send, wait });
  } finally {
    ws.close();
  }
}

interface Voice {
  send: (o: unknown) => unknown;
  wait: (types: string[], ms?: number) => Promise<VoiceEvent>;
}

async function note(v: Voice, text: string): Promise<boolean> {
  const got = v.wait(['conversation.item.added', 'conversation.item.created', 'conversation.item.done']);
  v.send({ type: 'conversation.item.create', item: { type: 'message', role: 'system', content: [{ type: 'input_text', text }] } });
  const e = await got;
  return e.type !== 'error' && e.type !== 'timeout' && e.type !== 'closed';
}

async function listen(v: Voice, on: boolean): Promise<boolean> {
  const got = v.wait(['session.updated']);
  v.send({
    type: 'session.update',
    session: {
      type: 'realtime',
      audio: { input: { turn_detection: { type: 'semantic_vad', eagerness: 'low', create_response: on, interrupt_response: on } } },
    },
  });
  return (await got).type === 'session.updated';
}

/** Makes the AI speak now, stopping whatever it was saying. */
async function speak(v: Voice): Promise<boolean> {
  for (let i = 0; i < 3; i++) {
    const got = v.wait(['response.created']);
    v.send({ type: 'response.create' });
    const e = await got;
    if (e.type === 'response.created') return true;
    if (e.error?.code !== 'conversation_already_has_active_response') return false;
    const done = v.wait(['response.done'], 5000);
    v.send({ type: 'response.cancel' });
    await done;
  }
  return false;
}

/** Tells the AI who is in the call. */
export async function tellPeople(cfg: ServerConfig, botId: string, text: string): Promise<boolean> {
  return Boolean(await withVoice(cfg, botId, (v) => note(v, text)));
}

/** The AI welcomes the team member, hands the call over and then stays quiet while the recording continues. */
export async function handOverToTeam(cfg: ServerConfig, botId: string, name: string, client: string): Promise<boolean> {
  return Boolean(
    await withVoice(cfg, botId, async (v) => {
      // Stop answering new speech first, so the handover is the last thing the AI says.
      if (!(await listen(v, false))) return false;
      await note(
        v,
        `${name}, a member of our firm's team, has just joined this call. ${name} is your colleague, not the client. Right now, welcome ${name} by name, give ${name} a two or three sentence summary of what ${client} has said so far (or say the conversation had only just started), say you are handing over to ${name}, and stop. Do not ask a question.`
      );
      return speak(v);
    })
  );
}

/** A team member is already leading the call, or arrived before the client: the AI stays quiet. */
export async function quietVoice(cfg: ServerConfig, botId: string, text: string): Promise<boolean> {
  return Boolean(
    await withVoice(cfg, botId, async (v) => {
      await note(v, text);
      return listen(v, false);
    })
  );
}

/** The team left and the client is still there: the AI picks the conversation up again. */
export async function resumeVoice(cfg: ServerConfig, botId: string, text: string, talk: boolean): Promise<boolean> {
  return Boolean(
    await withVoice(cfg, botId, async (v) => {
      await note(v, text);
      if (!(await listen(v, true))) return false;
      if (talk) await speak(v);
      return true;
    })
  );
}

export interface TranscriptLine {
  speaker: string;
  at: number;
  text: string;
}

interface Artifact {
  status?: { code?: string };
  data?: { download_url?: string | null };
}

interface Recording {
  id: string;
  started_at?: string | null;
  completed_at?: string | null;
  media_shortcuts?: { transcript?: Artifact | null; video_mixed?: Artifact | null; meeting_metadata?: { data?: { title?: string } } | null };
}

interface Bot {
  id: string;
  join_at?: string;
  metadata?: { conversation?: string };
  meeting_url?: { meeting_id?: string } | string;
  status_changes?: { code: string; created_at?: string }[];
  recordings?: Recording[];
}

/** Earlier AI calls, so meetings from before the history was kept can still be listed. */
export async function pastBots(cfg: ServerConfig) {
  const out: { botId: string; convId: string; meetingId: string; start: string; end: string; recorded: boolean; title?: string }[] = [];
  let path = '/bot/';
  for (let page = 0; page < 5 && path; page++) {
    const j = await recallFetch(cfg, path, { method: 'GET' });
    for (const b of (j.results as Bot[] | undefined) ?? []) {
      const convId = b.metadata?.conversation;
      const meetingId = typeof b.meeting_url === 'object' ? b.meeting_url?.meeting_id : '';
      if (!convId || !meetingId || !b.join_at) continue;
      const rec = b.recordings?.[0];
      const start = rec?.started_at || b.join_at;
      const end = rec?.completed_at || new Date(Date.parse(start) + 30 * 60_000).toISOString();
      const m = rec?.media_shortcuts;
      out.push({
        botId: b.id,
        convId,
        meetingId: String(meetingId),
        start,
        end,
        recorded: Boolean(m?.transcript || m?.video_mixed?.data?.download_url),
        title: m?.meeting_metadata?.data?.title || undefined,
      });
    }
    const next = typeof j.next === 'string' ? j.next : '';
    path = next.includes('/api/v1') ? next.slice(next.indexOf('/api/v1') + 7) : '';
  }
  return out;
}

/** The written record of a finished call, or null while Recall.ai is still preparing it. */
export async function botTranscript(cfg: ServerConfig, botId: string, create = false): Promise<TranscriptLine[] | null> {
  const j = (await recallFetch(cfg, `/bot/${encodeURIComponent(botId)}/`, { method: 'GET' })) as unknown as Bot;
  const changes = j.status_changes ?? [];
  const last = changes[changes.length - 1]?.code;
  if (!last || !['done', 'analysis_done', 'media_expired', 'fatal'].includes(last)) return null;
  const recordings = j.recordings ?? [];
  const lines: TranscriptLine[] = [];
  for (const rec of recordings) {
    let t = rec.media_shortcuts?.transcript;
    if (!t && create && rec.media_shortcuts?.video_mixed?.data?.download_url) {
      const listed = await recallFetch(cfg, `/transcript/?recording_id=${encodeURIComponent(rec.id)}`, { method: 'GET' });
      t = ((listed.results as Artifact[] | undefined) ?? [])[0];
      if (!t) {
        await recallFetch(cfg, `/recording/${encodeURIComponent(rec.id)}/create_transcript/`, {
          method: 'POST',
          body: JSON.stringify({
            provider: { recallai_async: { language_code: 'auto' } },
            diarization: { use_separate_streams_when_available: true },
          }),
        });
        return null;
      }
    }
    if (!t) continue;
    if (t.status?.code === 'processing') return null;
    if (!t.data?.download_url) continue;
    const r = await fetch(t.data.download_url, { signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`Recall.ai transcript download failed: ${r.status}.`);
    const parts = (await r.json()) as { participant?: { name?: string | null }; words?: { text: string; start_timestamp?: { relative?: number } }[] }[];
    for (const part of parts) {
      const speaker = part.participant?.name || 'Someone';
      for (const w of part.words ?? []) {
        if (w.text?.trim()) lines.push({ speaker, at: w.start_timestamp?.relative ?? 0, text: w.text.trim() });
      }
    }
  }
  return lines.sort((a, b) => a.at - b.at);
}

/** Books the AI receptionist to join the Zoom call shortly before it starts. Returns the Recall.ai bot ID. */
export async function scheduleReceptionist(
  cfg: ServerConfig,
  opts: {
    meetingUrl: string;
    /** Zoom host link with a host key: the AI starts the meeting itself, so nobody waits for the host. */
    hostUrl?: string;
    startMs: number;
    botName: string;
    instructions: string;
    convId: string;
    /** False when the caller greets the client itself. */
    webhook?: boolean;
  }
): Promise<string> {
  // A meeting starting within minutes gets the AI straight away, as people often join early.
  const soon = opts.startMs - Date.now() < 10 * 60_000;
  const joinAt = soon ? Date.now() : opts.startMs - EARLY_JOIN_MS;
  const hook = opts.webhook === false ? '' : `${await publicOrigin(cfg)}${RECALL_WEBHOOK_PATH}?token=${recallWebhookToken(cfg)}`;
  const j = await recallFetch(cfg, '/bot/', {
    method: 'POST',
    body: JSON.stringify({
      meeting_url: opts.hostUrl || opts.meetingUrl,
      bot_name: opts.botName.slice(0, 100),
      join_at: new Date(joinAt).toISOString(),
      variant: { zoom: 'web_4_core' },
      // The office Zoom account runs one meeting at a time, so an AI left alone in a call would block the next one.
      automatic_leave: { everyone_left_timeout: 60, noone_joined_timeout: 900, waiting_room_timeout: 1200 },
      metadata: { conversation: opts.convId.slice(0, 200) },
      recording_config: {
        // The AI's own voice is written down too, so the transcript holds both sides of the call.
        include_bot_in_recording: { audio: true },
        transcript: {
          provider: { recallai_streaming: { mode: 'prioritize_accuracy', language_code: 'auto' } },
          diarization: { use_separate_streams_when_available: true },
        },
        ...(hook ? { realtime_endpoints: [{ type: 'webhook', url: hook, events: ['participant_events.join', 'participant_events.leave'] }] } : {}),
      },
      output_media: { audio: { kind: 'openai', config: { session: voiceSession(opts.instructions) } } },
    }),
  });
  if (typeof j.id !== 'string') throw new Error('Recall.ai did not return a bot ID.');
  return j.id;
}
