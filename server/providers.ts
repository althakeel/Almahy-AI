import type { ServerConfig } from './config';
import type { AiProvider } from '../src/training/store';
import type { ApiMessage } from '../src/training/ai';

/** Relevance AI accepts `project_id:api_key` (or `region:project_id:api_key`). A bare key is combined with the project. */
export function buildRelevanceAuth(rawKey: string, projectId: string) {
  const k = rawKey.trim();
  if (!k) return '';
  return k.includes(':') ? k : `${projectId}:${k}`;
}

export const relevanceBaseUrl = (region: string) =>
  `https://api-${region}.stack.tryrelevance.com/latest`;

export async function callOpenAi(cfg: ServerConfig, model: string, messages: ApiMessage[]) {
  const usedModel = model || cfg.openaiModel || 'gpt-4o-mini';
  const r = await fetch(`${cfg.openaiBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.openaiKey}` },
    body: JSON.stringify({ model: usedModel, messages, temperature: 0.6 }),
    signal: AbortSignal.timeout(45_000),
  });
  const j = (await r.json().catch(() => ({}))) as {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string };
  };
  if (!r.ok) {
    throw new Error(
      r.status === 401
        ? 'OpenAI rejected the key. Check OPENAI_API_KEY.'
        : r.status === 429
        ? 'OpenAI quota or rate limit reached.'
        : j.error?.message || `OpenAI returned an error (${r.status}).`
    );
  }
  return { reply: j.choices?.[0]?.message?.content ?? '', model: usedModel };
}

export async function callGemini(cfg: ServerConfig, model: string, messages: ApiMessage[]) {
  const usedModel = model || 'gemini-2.5-flash';
  const systemText = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n');
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  if (contents.length === 0) contents.push({ role: 'user', parts: [{ text: 'Hello' }] });

  const body: Record<string, unknown> = { contents, generationConfig: { temperature: 0.6 } };
  if (systemText) body.systemInstruction = { parts: [{ text: systemText }] };

  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      usedModel
    )}:generateContent?key=${encodeURIComponent(cfg.geminiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45_000),
    }
  );
  const j = (await r.json().catch(() => ({}))) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    error?: { message?: string };
  };
  if (!r.ok) {
    throw new Error(
      r.status === 400 || r.status === 403
        ? j.error?.message || 'Gemini rejected the key or model. Check GEMINI_API_KEY.'
        : r.status === 429
        ? 'Gemini quota or rate limit reached.'
        : j.error?.message || `Gemini returned an error (${r.status}).`
    );
  }
  const parts = j.candidates?.[0]?.content?.parts ?? [];
  return { reply: parts.map((p) => p.text ?? '').join('').trim(), model: usedModel };
}

export async function callRelevance(cfg: ServerConfig, agentId: string, messages: ApiMessage[]) {
  if (!agentId) {
    throw new Error('Select or sync a Relevance AI agent first (Train AI → Send to Relevance AI).');
  }
  const auth = buildRelevanceAuth(cfg.relevanceKey, cfg.relevanceProject);
  const base = relevanceBaseUrl(cfg.relevanceRegion);
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? 'Hello';

  const triggerRes = await fetch(`${base}/agents/trigger`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: auth },
    body: JSON.stringify({ agent_id: agentId, message: { role: 'user', content: lastUser } }),
    signal: AbortSignal.timeout(45_000),
  });
  const tj = (await triggerRes.json().catch(() => ({}))) as {
    job_info?: { studio_id?: string; job_id?: string };
    output?: { answer?: string };
    message?: string;
    error?: string;
  };
  if (!triggerRes.ok) {
    throw new Error(
      tj.error || tj.message || `Relevance AI trigger failed (${triggerRes.status}). Check the key and agent ID.`
    );
  }
  if (tj.output?.answer) return { reply: tj.output.answer, model: agentId };

  const studioId = tj.job_info?.studio_id || agentId;
  const jobId = tj.job_info?.job_id;
  if (!jobId) return { reply: '', model: agentId };

  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 1200));
    const pollRes = await fetch(
      `${base}/studios/${encodeURIComponent(studioId)}/async_poll/${encodeURIComponent(jobId)}`,
      { headers: { Authorization: auth }, signal: AbortSignal.timeout(15_000) }
    );
    if (!pollRes.ok) continue;
    const pj = (await pollRes.json().catch(() => ({}))) as {
      type?: string;
      updates?: {
        output?: { output?: { answer?: string; message?: string }; answer?: string; message?: string };
      }[];
    };
    const updates = pj.updates ?? [];
    for (let i = updates.length - 1; i >= 0; i--) {
      const o = updates[i].output;
      const ans = o?.output?.answer || o?.answer || o?.output?.message || o?.message;
      if (ans) return { reply: ans, model: agentId };
    }
    if (pj.type === 'complete' || pj.type === 'failed') break;
  }
  return { reply: '', model: agentId };
}

export function providerReady(cfg: ServerConfig, provider: AiProvider) {
  return provider === 'gemini'
    ? Boolean(cfg.geminiKey)
    : provider === 'relevance'
    ? Boolean(cfg.relevanceKey)
    : Boolean(cfg.openaiKey);
}

/** Calls the chosen provider directly (server side, keys never leave the server). */
export async function callProvider(
  cfg: ServerConfig,
  provider: AiProvider,
  model: string,
  messages: ApiMessage[],
  agentId?: string
): Promise<{ reply: string; provider: AiProvider; model: string }> {
  if (!providerReady(cfg, provider)) {
    const name = provider === 'gemini' ? 'GEMINI_API_KEY' : provider === 'relevance' ? 'RELEVANCE_API_KEY' : 'OPENAI_API_KEY';
    throw new Error(`${name} is not set on the server.`);
  }
  if (provider === 'relevance') {
    const r = await callRelevance(cfg, agentId || model, messages);
    return { ...r, provider };
  }
  if (provider === 'gemini') {
    const r = await callGemini(cfg, model, messages);
    return { ...r, provider };
  }
  const r = await callOpenAi(cfg, model, messages);
  return { ...r, provider };
}
