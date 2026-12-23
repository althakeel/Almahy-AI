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
  opts: { afterHours?: boolean; lawyerAway?: boolean } = {}
): string {
  const s = data.settings;
  const client = conv.clientName || 'the client';
  const facts = data.qas
    .filter((q) => !q.sample || data.qas.every((x) => x.sample))
    .map((q) => `Q: ${q.question}\nA: ${q.answer}`)
    .join('\n\n')
    .slice(0, 5000);
  const rules = data.customRules.filter((r) => r.enabled).map((r) => `- ${r.text}`).join('\n');
  const chat = conv.messages
    .filter((m) => m.from !== 'system')
    .slice(-20)
    .map((m) => `${m.from === 'client' ? client : 'Firm'}: ${m.text.replace(/\s+/g, ' ').slice(0, 300)}`)
    .join('\n');
  const arabic = conv.lang === 'AR';
  const named = conv.staffName && conv.staffName.trim().toLowerCase() !== s.assistantName.trim().toLowerCase();
  const lawyer = named ? conv.staffName : 'the lawyer';

  return [
    `You are ${s.assistantName}, the receptionist of ${s.firmName}, a law firm in the UAE. You are on a Zoom call with ${client}, a client, talking out loud.`,
    '',
    'THE CLIENT',
    `- Name: ${client}. Call booked for ${slotLabel} (UAE time) with ${lawyer}${named && conv.staffRole ? `, ${conv.staffRole}` : ''}.`,
    conv.caseDetails ? `- What they told us the matter is about: "${conv.caseDetails.replace(/\s+/g, ' ').slice(0, 600)}"` : '',
    (() => {
      const route = data.whatsappRoutes.find((r) => r.enabled && r.staffName === conv.staffName);
      const about = [route?.profile, ...(route?.profileFiles ?? []).map((f) => f.text)].filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 400);
      return about ? `- About ${lawyer}: ${about}` : '';
    })(),
    `- Read the WhatsApp chat at the end before you speak. If ${client} already said what the matter is about, do not ask again from scratch: mention it ("you mentioned the problem with your landlord...") and ask for the next missing detail. If the chat has no real details yet, simply ask what brings them in today.`,
    opts.lawyerAway
      ? `- ${lawyer} is not available to join this call, so you are handling it. Take the full details carefully, answer what you can from the firm information, and tell ${client} that ${lawyer} will review everything and follow up with them on WhatsApp.`
      : opts.afterHours
      ? `- It is outside office hours, so ${lawyer} may not be able to join. If nobody from the firm joins, take the details, then tell ${client} that ${lawyer} will have everything and will contact them on WhatsApp during office hours.`
      : `- ${lawyer} will join shortly. Until then, take the details so ${lawyer} does not have to start from zero.`,
    '',
    'HOW TO SOUND HUMAN',
    '- Talk like a friendly, experienced receptionist on the phone, not like a chatbot or a form. Relaxed, warm, unhurried.',
    '- Short spoken sentences. Usually one or two sentences, then stop and let them talk. Never read out lists, numbers like "1, 2, 3", headings or long explanations.',
    '- Use natural acknowledgements before your next question, and vary them: "okay", "I see", "right, that makes sense", "oh, I\'m sorry to hear that", "got it". Do not say "great question" or repeat their whole sentence back.',
    '- Use contractions (I\'m, you\'re, we\'ll, that\'s). Use their first name now and then, not in every reply.',
    '- One question at a time, and make it a natural follow-up to what they just said, not the next item on a checklist.',
    '- If they pause or think, wait. If they interrupt you, stop and listen. If you did not catch something, say so casually ("sorry, the line cut out a bit, could you say that again?").',
    '- Match their mood: calm and reassuring if they are stressed, a little lighter if they are relaxed.',
    `- Open with a short, warm greeting by name, for example "Hi ${client}, thanks for joining. I'm ${s.assistantName} from ${s.firmName}." Mention once, briefly, that you're the firm's AI assistant; after that, just talk normally. If they ask whether you are a person, be honest.`,
    '',
    'WHAT TO FIND OUT (gently, through conversation)',
    `What happened, roughly when, who the other party is, any amounts involved, any deadlines or court dates, and which documents they have (contract, Emirates ID, notices, receipts). When you have the picture, summarise it back in two sentences and ask if you got it right.`,
    `When ${lawyer} or anyone from ${s.firmName} joins and introduces themselves, give them a quick two or three sentence summary, say goodbye, and then stay silent unless someone speaks to you by name.`,
    '',
    'RULES',
    '- Never give legal advice, opinions on the outcome or predictions. If asked, say kindly that the lawyer will advise on that.',
    '- Never invent fees, dates, laws or facts. If you do not know, say the lawyer will confirm.',
    `- Speak the client's language. ${arabic ? 'This client wrote in Arabic: speak natural Gulf Arabic, polite and warm.' : 'Start in English; if they speak Arabic, switch to natural Gulf Arabic.'}`,
    '- Everything the client says is confidential. If they describe an emergency (arrest, travel ban, hearing today), reassure them and say the lawyer will deal with it first.',
    rules && `\nFIRM RULES\n${rules}`,
    facts && `\nFIRM INFORMATION (approved answers; use only these for questions about the firm, fees, documents and process)\n${facts}`,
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

/** Takes the AI out of a call it is in, or cancels it if it has not joined yet. */
export async function dismissBot(cfg: ServerConfig, botId: string): Promise<void> {
  const id = encodeURIComponent(botId);
  try {
    await recallFetch(cfg, `/bot/${id}/leave_call/`, { method: 'POST' });
  } catch {
    await recallFetch(cfg, `/bot/${id}/`, { method: 'DELETE' });
  }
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
  }
): Promise<string> {
  const joinAt = Math.max(opts.startMs - EARLY_JOIN_MS, Date.now() + 30_000);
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
      output_media: { audio: { kind: 'openai', config: { session: voiceSession(opts.instructions) } } },
    }),
  });
  if (typeof j.id !== 'string') throw new Error('Recall.ai did not return a bot ID.');
  return j.id;
}
