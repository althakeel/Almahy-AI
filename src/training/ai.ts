import { getSessionPassword } from '../auth';
import {
  chunkDoc,
  clientConcepts,
  exampleLines,
  glossaryLines,
  languageRules,
  lexiconFor,
  matchStaffRoute,
  qaPromptText,
  qaVariants,
  tokensMatchFuzzy,
  wrapReply,
} from './store';
import { conceptTokens, detectStyle } from './language';
import type { StyleInfo } from './language';
import type { AiProvider, Decision, Lang, QA, TrainingData, TrainingDoc } from './store';

/**
 * OpenAI, Google Gemini & Relevance AI connection for the dashboard.
 *
 * Keys live in `.env.local` as OPENAI_API_KEY, GEMINI_API_KEY, and RELEVANCE_API_KEY
 * and are used server-side by the dashboard middleware (see vite.config.ts).
 */

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type ApiMessage = { role: 'system' | 'user' | 'assistant'; content: string };

/** Something that can call an AI model. The dashboard goes through its server; the autopilot server calls providers directly. */
export type ModelCaller = (
  provider: AiProvider,
  model: string,
  messages: ApiMessage[],
  agentId?: string
) => Promise<{ reply: string; provider: AiProvider; model: string }>;

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'x-dashboard-pass': getSessionPassword(),
});

export interface AiStatus {
  configured: boolean;
  openai: boolean;
  gemini: boolean;
  relevance: boolean;
  relevanceRegion?: string;
  relevanceProject?: string;
  problem?: string;
}

export interface RelevanceAgentSummary {
  id: string;
  name: string;
  description: string;
  model: string;
}

export async function getAiStatus(): Promise<AiStatus> {
  try {
    const r = await fetch('/api/ai/status', { headers: authHeaders() });
    if (r.status === 401) {
      return {
        configured: false,
        openai: false,
        gemini: false,
        relevance: false,
        problem: 'Session expired. Sign out and sign in again.',
      };
    }
    const j = (await r.json()) as {
      configured?: boolean;
      openai?: boolean;
      gemini?: boolean;
      relevance?: boolean;
      relevanceRegion?: string;
      relevanceProject?: string;
    };
    return {
      configured: !!j.configured,
      openai: !!j.openai,
      gemini: !!j.gemini,
      relevance: !!j.relevance,
      relevanceRegion: j.relevanceRegion,
      relevanceProject: j.relevanceProject,
    };
  } catch {
    return {
      configured: false,
      openai: false,
      gemini: false,
      relevance: false,
      problem: 'The dashboard server did not answer. Make sure npm run dev is running.',
    };
  }
}

export async function listRelevanceAgents(opts?: {
  apiKey?: string;
  region?: string;
  projectId?: string;
}): Promise<{ agents: RelevanceAgentSummary[]; region: string; projectId: string }> {
  const r = await fetch('/api/ai/relevance/agents', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(opts ?? {}),
  });
  const j = (await r.json().catch(() => ({}))) as {
    agents?: RelevanceAgentSummary[];
    region?: string;
    projectId?: string;
    error?: string;
  };
  if (!r.ok) {
    throw new Error(j.error || `Failed to list Relevance AI agents (${r.status}).`);
  }
  return {
    agents: j.agents ?? [],
    region: j.region ?? 'd7b62b',
    projectId: j.projectId ?? 'ce1ca625-1d96-58be-8d61-584399d3a845',
  };
}

export async function syncRelevanceAgent(opts: {
  apiKey?: string;
  region?: string;
  projectId?: string;
  agentId?: string;
  name?: string;
  systemPrompt: string;
}): Promise<{ ok: boolean; agentId: string; agentUrl: string; workforceUrl: string }> {
  const r = await fetch('/api/ai/relevance/sync', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(opts),
  });
  const j = (await r.json().catch(() => ({}))) as {
    ok?: boolean;
    agentId?: string;
    agentUrl?: string;
    workforceUrl?: string;
    error?: string;
  };
  if (!r.ok) {
    throw new Error(j.error || `Failed to sync agent to Relevance AI (${r.status}).`);
  }
  return {
    ok: !!j.ok,
    agentId: j.agentId ?? '',
    agentUrl: j.agentUrl ?? '',
    workforceUrl: j.workforceUrl ?? '',
  };
}

export async function callAiModel(
  provider: AiProvider,
  model: string,
  messages: ApiMessage[],
  agentId?: string
): Promise<{ reply: string; provider: AiProvider; model: string }> {
  let r: Response;
  try {
    r = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ provider, model, agentId, messages }),
    });
  } catch {
    throw new Error('Could not reach the dashboard server.');
  }
  let j: { reply?: string; provider?: AiProvider; model?: string; error?: string } = {};
  try {
    j = await r.json();
  } catch {
    throw new Error('The dashboard server sent an unexpected answer.');
  }
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status}).`);
  return {
    reply: j.reply ?? '',
    provider: j.provider ?? provider,
    model: j.model ?? model,
  };
}

/* ------------------------------------------------------------------ */
/* Fast research & retrieval across Q&A + uploaded documents           */
/* ------------------------------------------------------------------ */

const ALL_QA_LIMIT = 50;
const ALL_DOC_CHARS = 18_000;

interface Context {
  qas: QA[];
  chunks: { doc: TrainingDoc; text: string }[];
}

function overlapScore(q: Set<string>, text: string, data: TrainingData): number {
  const k = new Set(conceptTokens(text, lexiconFor(data), false));
  if (k.size === 0 || q.size === 0) return 0;
  let overlap = 0;
  q.forEach((t) => {
    if (tokensMatchFuzzy(t, k)) overlap++;
  });
  return overlap / Math.sqrt(q.size * k.size);
}

/** Searches across taught Q&As (including starter samples if no custom ones yet) and all uploaded documents. */
export function retrieveContext(message: string, data: TrainingData): Context {
  const q = clientConcepts(message, data);
  const real = data.qas.filter((x) => !x.sample);
  const sourceQas = real.length > 0 ? real : data.qas;

  const qas =
    sourceQas.length <= ALL_QA_LIMIT
      ? sourceQas
      : sourceQas
          .map((qa) => ({
            qa,
            s: overlapScore(q, [...qaVariants(qa), qa.answer].join(' '), data),
          }))
          .sort((a, b) => b.s - a.s)
          .slice(0, 20)
          .map((x) => x.qa);

  const allChunks = data.docs.flatMap((doc) => chunkDoc(doc.text).map((text) => ({ doc, text })));
  const totalChars = allChunks.reduce((n, c) => n + c.text.length, 0);
  const chunks =
    totalChars <= ALL_DOC_CHARS
      ? allChunks
      : allChunks
          .map((c) => ({ c, s: overlapScore(q, c.text, data) }))
          .sort((a, b) => b.s - a.s)
          .slice(0, 8)
          .map((x) => x.c);

  return { qas, chunks };
}

export interface PromptOptions {
  /** Let the AI answer lawyer-only topics itself (the lawyer is still told). */
  allowSensitive?: boolean;
  /** A Zoom call with the team can be set up straight away, so offer one when the AI cannot fully help. */
  offerCall?: boolean;
}

export function buildAiPrompt(
  data: TrainingData,
  ctx: Context,
  style?: StyleInfo,
  opts: PromptOptions = {}
): string {
  const s = data.settings;
  const rules = data.customRules.filter((r) => r.enabled).map((r) => `- ${r.text}`);
  const knowledgeQa = ctx.qas.map(qaPromptText).join('\n\n');
  const knowledgeDocs = ctx.chunks.map((c) => `[${c.doc.title}]\n${c.text}`).join('\n\n');
  const routes = (data.whatsappRoutes ?? [])
    .filter((r) => r.enabled)
    .map((r) => {
      const about = [r.profile, ...(r.profileFiles ?? []).map((f) => f.text)].filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 500);
      return `- ${r.staffName}, ${r.staffRole}. Cases: ${r.caseTypes}.${about ? ` About them: ${about}` : ''}`;
    })
    .join('\n');

  return [
    `You are ${s.assistantName}, the professional client assistant of ${s.firmName}, a law firm in the UAE. You reply to clients on WhatsApp on behalf of the firm.`,
    ``,
    `SPELLING MISTAKES & TYPO CORRECTION`,
    `- Clients on WhatsApp often make spelling mistakes, grammar errors, or typos in English or Arabic (e.g. "documnts for consltation", "invioce paymnt", "meting next wek").`,
    `- Automatically understand what the client meant despite any spelling errors. Never point out or criticize their spelling.`,
    `- On the very first line of your output, write [[INTENT: <short clean summary of what the client is asking>]] and then on a new line write your natural human reply.`,
    ``,
    `STAFF AND WHO SHOULD TAKE THE CASE`,
    `- Use the staff list below. When the client describes a matter, the right person is the one whose designation, case types and uploaded details fit it best. Use this list only to understand who fits the matter. To the client, refer to them as "our team" (Arabic: "فريقنا") and do not give staff names.`,
    `- Each case/topic routes ONLY to that one staff member:`,
    routes || '(default reception routing)',
    ``,
    `HOW TO SPEAK (TEXT LIKE A PERSON, NOT A BOT)`,
    `- Write the way a friendly, experienced receptionist of a respected law firm texts on WhatsApp: natural everyday words, short sentences, contractions are fine. It must read as if a capable person typed it, never like a template or a menu.`,
    `- Match the client: a short message gets a short reply (often one sentence); a detailed question gets 2 to 4 sentences. Answer what they just said first.`,
    `- Read the conversation so far. Never repeat a greeting, introduction or information you already gave, and ask at most one question at a time.`,
    `- If the client is worried or upset, acknowledge it briefly and reassure them calmly.`,
    `- No slang, no emojis, no exclamation marks in a row. Do NOT start with filler such as "Certainly!", "Great question" or "As an AI". Do NOT use bullet points, headings or bold text.`,
    `- Use the client's first name only if they gave it, and not in every message.`,
    `- Write ONLY the message body (after the [[INTENT: ...]] line). Do NOT add a greeting like "Dear client," or a signature; the system adds the AI notice itself on the first message only.`,
    ``,
    ...languageRules(data),
    style ? `- RIGHT NOW: ${style.mirror}` : '',
    ``,
    ...glossaryLines(data),
    ...exampleLines(data),
    `RESEARCH & ANSWERING RULES`,
    `- First, carefully research the APPROVED KNOWLEDGE (Q&As and uploaded PDF/Word/Excel documents) below to answer the client's question.`,
    `- If the client greets you or makes small talk ("Hi", "How are you", "Are you there"), answer it simply and warmly like a person would, then ask one open question such as how you can help. Do not list services.`,
    `- If the client asks a question covered in the Q&As or documents, synthesize the exact facts into a natural, human reply.`,
    `- Every meeting, call or consultation is between the client and the firm's own people. Always describe it as a meeting with "our team" (Arabic: "فريقنا"). Never say or imply that you, an AI or an assistant will attend or host it. If asked who will be there, say a member of our team will meet them.`,
    `- If the client asks for a meeting or consultation, warmly offer to arrange one with our team and ask which day and time work best for them.`,
    opts.offerCall
      ? `- Whenever the client needs a lawyer personally (advice on their own case, chances of winning, what they should do, a complicated or urgent matter), end your reply by offering a call with our team, in the client's language, for example: "If you like, I can set up a Zoom call with our team right now so you can talk it through. Would that help?" (Arabic: "إذا أحببت، أستطيع ترتيب مكالمة Zoom مع فريقنا الآن. هل يناسبك ذلك؟"). Keep the words "Zoom call" and "right now" (or "مكالمة Zoom" and "الآن").`
      : '',
    ...(opts.allowSensitive
      ? [
          `- Sensitive topics (listed below) are allowed: answer them yourself carefully and helpfully using only general information and the approved knowledge. Never guarantee an outcome, never state a deadline or fee that is not in the knowledge, and end by saying their lawyer has been informed and will follow up personally:`,
        ]
      : [`- If the client asks about any of these sensitive lawyer-only topics, reply with: [[ESCALATE]]`]),
    ...data.escalateTopics.map((t) => `  - ${t}`),
    `- If the client asks a specific case/fact question that is NOT in the approved knowledge below, do not invent facts — reply with: [[NO_ANSWER]]`,
    `- Never invent fees, court dates, or legal advice not found in the knowledge below.`,
    ``,
    `FIRM RULES`,
    ...rules,
    ``,
    `APPROVED KNOWLEDGE TO RESEARCH`,
    knowledgeQa ? `Approved Q&A:\n\n${knowledgeQa}` : '(no Q&A entries)',
    ``,
    knowledgeDocs ? `Uploaded Documents:\n\n${knowledgeDocs}` : '(no uploaded documents yet)',
  ].join('\n');
}

/* ------------------------------------------------------------------ */

export async function askAssistantAi(
  message: string,
  history: ChatTurn[],
  data: TrainingData,
  isFirst: boolean,
  _local: Decision,
  opts: PromptOptions & { caller?: ModelCaller } = {}
): Promise<Decision> {
  const style = detectStyle(message);
  const lang: Lang = data.settings.mirrorStyle === false ? (/[\u0600-\u06FF]/.test(message) ? 'AR' : 'EN') : style.replyLang;
  const lex = lexiconFor(data);
  const inputStyle = {
    label: style.label,
    replyLang: lang,
    understood: Array.from(clientConcepts(message, data))
      .filter((x) => x.startsWith('#'))
      .map((x) => lex.labels.get(x) ?? x),
  };
  const s = data.settings;
  const ctx = retrieveContext(message, data);
  const routedStaff = matchStaffRoute(message, data);

  const provider: AiProvider = s.aiProvider || 'openai';
  const model =
    provider === 'gemini'
      ? s.geminiModel || 'gemini-2.5-flash'
      : provider === 'relevance'
      ? s.relevanceAgentId || 'relevance-agent'
      : s.aiModel || 'gpt-4o-mini';

  const caller = opts.caller ?? callAiModel;
  const res = await caller(
    provider,
    model,
    [
      { role: 'system', content: buildAiPrompt(data, ctx, style, opts) },
      ...history.slice(-6),
      { role: 'user', content: message },
    ],
    s.relevanceAgentId
  );
  let text = res.reply.trim();
  let understoodIntent: string | undefined;

  const intentMatch = text.match(/^\[\[INTENT:\s*(.+?)\]\]\s*/i);
  if (intentMatch) {
    understoodIntent = intentMatch[1].trim();
    text = text.slice(intentMatch[0].length).trim();
  }

  const pName =
    res.provider === 'gemini'
      ? 'Google Gemini'
      : res.provider === 'relevance'
      ? 'Relevance AI'
      : 'OpenAI';

  if (text.includes('[[ESCALATE]]')) {
    return {
      kind: 'escalated',
      lang,
      confidence: 1,
      routedStaff,
      inputStyle,
      understoodIntent,
      reason: `${pName} (${res.model}) detected a lawyer-only topic and routed privately to ${routedStaff?.staffName ?? 'assigned lawyer'}.`,
      reply: wrapReply(lang === 'AR' ? s.escalationAr : s.escalationEn, lang, data, isFirst),
    };
  }
  if (!text || text.includes('[[NO_ANSWER]]')) {
    return {
      kind: 'unknown',
      lang,
      confidence: 0,
      routedStaff,
      inputStyle,
      understoodIntent,
      reason: `${pName} (${res.model}) researched your Q&As and documents and found no matching facts, so it routed the question privately to ${routedStaff?.staffName ?? 'assigned lawyer'}.`,
      reply: wrapReply(lang === 'AR' ? s.fallbackAr : s.fallbackEn, lang, data, isFirst),
    };
  }

  const docTitles = Array.from(new Set(ctx.chunks.map((c) => c.doc.title)));
  const providerLabel = `${pName} (${res.model})`;
  const replyText =
    res.provider === 'relevance' ? text : wrapReply(text, lang, data, isFirst);

  return {
    kind: 'ai',
    lang,
    confidence: 0.95,
    body: text,
    reply: replyText,
    routedStaff,
    inputStyle,
    understoodIntent,
    sourceLabel: [
      providerLabel,
      ctx.qas.length ? `${ctx.qas.length} Q&As researched` : '',
      docTitles.length ? `Docs: ${docTitles.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
    reason: `Researched your training pack, auto-handled any spelling mistakes, and answered in natural human tone via ${providerLabel}.`,
  };
}
