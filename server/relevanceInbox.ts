import type { ServerConfig } from './config';
import { buildRelevanceAuth, relevanceBaseUrl } from './providers';
import { relevanceReady } from './relevance';
import type { Storage } from './storage';
import type { ConvMessage, ConvStatus, Conversation } from '../src/autopilot/types';
import type { TrainingData } from '../src/training/store';

/**
 * Copies the WhatsApp chats answered by the Relevance AI agent into the dashboard inbox (read-only),
 * by polling Relevance's conversation API. Works from any machine: nothing has to reach this server.
 */

type Json = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {});

async function call(cfg: ServerConfig, path: string, init: { method: 'GET' | 'POST'; query?: Json; body?: unknown }): Promise<Json> {
  const url = new URL(`${relevanceBaseUrl(cfg.relevanceRegion)}${path}`);
  for (const [k, v] of Object.entries(init.query ?? {})) url.searchParams.set(k, typeof v === 'string' ? v : JSON.stringify(v));
  const r = await fetch(url, {
    method: init.method,
    headers: { 'Content-Type': 'application/json', Authorization: buildRelevanceAuth(cfg.relevanceKey, cfg.relevanceProject) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(25_000),
  });
  const j = (await r.json().catch(() => ({}))) as Json;
  if (!r.ok) throw new Error(`Relevance AI ${path}: ${str(j.message) || str(j.error) || r.status}`);
  return j;
}

interface RemoteConv {
  id: string;
  updatedAt: string;
  /** Changes whenever the chat does. update_datetime alone stays put when the agent replies, the run state does not. */
  version: string;
  title: string;
}

async function listConversations(cfg: ServerConfig, agentId: string): Promise<RemoteConv[]> {
  let rows: unknown[];
  try {
    const j = await call(cfg, '/agents/conversations/list', {
      method: 'GET',
      query: {
        include_agent_details: 'false',
        include_debug_info: 'false',
        filters: [
          { field: 'conversation.is_debug_mode_task', filter_type: 'exact_match', condition: '!=', condition_value: true },
          { field: 'conversation.agent_id', filter_type: 'exact_match', condition: '==', condition_value: [agentId] },
        ],
        sort: [{ update_datetime: 'desc' }],
        page_size: '40',
      },
    });
    rows = Array.isArray(j.results) ? j.results : [];
  } catch {
    const j = await call(cfg, '/knowledge/sets/list', {
      method: 'POST',
      body: {
        filters: [
          { filter_type: 'exact_match', field: 'type', condition_value: 'conversation' },
          { filter_type: 'exact_match', field: 'conversation.agent_id', condition_value: agentId },
        ],
        include_hidden: true,
        page_size: 40,
      },
    });
    rows = Array.isArray(j.results) ? j.results : [];
  }
  return rows
    .map((row) => {
      const r = obj(row);
      const meta = obj(r.metadata);
      const conv = obj(meta.conversation);
      const updatedAt =
        str(r.update_datetime) ||
        str(meta.update_datetime) ||
        str(meta.update_date) ||
        str(meta.update_date_) ||
        str(meta.insert_datetime) ||
        str(meta.insert_date_);
      return {
        id: str(r.knowledge_set) || str(r.conversation_id) || str(conv.id),
        updatedAt,
        version: [updatedAt, str(conv.state), String(conv.active_execution_time_ms ?? '')].join('|'),
        title: str(conv.title) || str(meta.title) || str(r.title),
      };
    })
    .filter((c) => c.id);
}

/** Text of a message whatever shape Relevance uses for it. */
function textOf(m: Json): string {
  const c = m.content;
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map((p) => (typeof p === 'string' ? p : str(obj(p).text))).join('\n');
  return str(obj(c).text) || str(m.text) || str(m.message);
}

interface RemoteMsg {
  id: string;
  role: string;
  text: string;
  at: string;
  tool: string;
  error: string;
}

async function listMessages(cfg: ServerConfig, convId: string): Promise<RemoteMsg[]> {
  const j = await call(cfg, '/knowledge/list', {
    method: 'POST',
    body: { knowledge_set: convId, page_size: 200, sort: [{ insert_date_: 'desc' }] },
  });
  const rows = Array.isArray(j.results) ? j.results : [];
  return rows
    .map((row, i) => {
      const r = obj(row);
      const data = obj(r.data);
      const m = obj(data.message);
      return {
        id: str(r.document_id) || str(r._id) || `${convId}-${i}`,
        role: str(m.role),
        text: textOf(m).trim(),
        at: str(r.insert_date_) || str(data.insert_date_) || str(m.created_at),
        tool: str(obj(m.action_details).name) || str(m.tool_name) || str(obj(m.action).name),
        error: str(m.role).endsWith('error')
          ? str(obj(m.llm_explanation).title) || str(obj(Array.isArray(m.errors) ? m.errors[0] : m.errors).body).slice(0, 160) || 'Unknown error'
          : '',
      };
    })
    .reverse();
}

const PHONE = /(?:\+|00)?(?:971|91|92|20|966|974|973|968|965|44|1)\d{7,11}/;

/** Relevance's WhatsApp trigger sends "New WhatsApp reply from <name>:\n<text>\nchat_id: <id>". */
const WA_TRIGGER = /^New WhatsApp (?:reply|message) from (.+?):\s*\n([\s\S]*?)(?:\n\s*chat_id:\s*\S+\s*)?$/i;

/** WhatsApp triggers usually put the sender's number (and sometimes name) in the first message or the title. */
function sender(title: string, firstUser: string): { phone: string; name: string } {
  const hay = `${title}\n${firstUser}`;
  const phone = (hay.replace(/[\s-]/g, '').match(PHONE)?.[0] ?? '').replace(/^\+|^00/, '');
  const wa = firstUser.match(WA_TRIGGER)?.[1]?.trim();
  const name =
    (wa && !/^\+?\d[\d\s-]+$/.test(wa) ? wa : '') ||
    hay.match(/(?:from|name)[:\s]+([A-Za-z\u0600-\u06FF][\w\u0600-\u06FF .'-]{1,40}?)(?:\s*[,(:\n]|\s+\+?\d|$)/i)?.[1]?.trim() ||
    '';
  return { phone, name };
}

/** The client's actual words when the trigger wraps them, e.g. "WhatsApp message from +971…: hello". */
function clientText(t: string): string {
  const wa = t.match(WA_TRIGGER);
  if (wa) return wa[2].trim();
  const m = t.match(/(?:message|text|body)["']?\s*[:=]\s*["']?([\s\S]+?)["']?\s*(?:[,}]|$)/i);
  return (m && m[1].length < t.length ? m[1] : t).trim();
}

const isArabic = (t: string) => /[\u0600-\u06FF]/.test(t);

function statusFrom(msgs: ConvMessage[], d: TrainingData): ConvStatus {
  if (msgs[msgs.length - 1]?.from === 'system' && msgs[msgs.length - 1].text.startsWith('The AI could not reply')) return 'needs_staff';
  const ai = msgs.filter((m) => m.from === 'ai');
  if (ai.some((m) => /zoom\.us\/j\//i.test(m.text))) return 'booked';
  const last = ai[ai.length - 1]?.text ?? '';
  const handover = [d.settings.escalationEn, d.settings.escalationAr, d.settings.fallbackEn, d.settings.fallbackAr]
    .map((s) => s.slice(0, 40))
    .filter(Boolean);
  return handover.some((h) => last.includes(h)) ? 'needs_staff' : 'ai';
}

export class RelevanceInbox {
  private busy = false;
  lastRun: { at: string; ok: boolean; detail: string; chats: number } | null = null;

  constructor(private db: Storage, private log: (level: 'info' | 'warning', text: string) => void) {}

  async sync(cfg: ServerConfig, d: TrainingData): Promise<void> {
    const agentId = d.settings.relevanceAgentId;
    if (this.busy || !relevanceReady(cfg) || !agentId) return;
    this.busy = true;
    try {
      const remote = await listConversations(cfg, agentId);
      let changed = 0;
      for (const rc of remote) {
        const id = `rel-${rc.id}`;
        const prev = await this.db.getConversation(id);
        if (prev && prev.externalUpdatedAt === rc.version) continue;

        const raw = await listMessages(cfg, rc.id);
        const messages: ConvMessage[] = [];
        for (const m of raw) {
          if (m.error) {
            messages.push({ id: m.id, from: 'system', text: `The AI could not reply: ${m.error}`, at: m.at || rc.updatedAt });
            continue;
          }
          if (!m.text && !m.tool) continue;
          if (m.role === 'user') messages.push({ id: m.id, from: 'client', text: clientText(m.text), at: m.at || rc.updatedAt });
          else if (m.role === 'agent' || m.role === 'assistant') messages.push({ id: m.id, from: 'ai', text: m.text, at: m.at || rc.updatedAt, kind: 'ai' });
          else if (m.tool) messages.push({ id: m.id, from: 'system', text: `Used ${m.tool}`, at: m.at || rc.updatedAt });
        }
        if (!messages.length) continue;

        const firstUser = raw.find((m) => m.role === 'user')?.text ?? '';
        const who = sender(rc.title, firstUser);
        const newClient = messages.filter((m) => m.from === 'client' && !prev?.messages.some((p) => p.id === m.id)).length;
        const last = messages[messages.length - 1];
        const conv: Conversation = {
          id,
          source: 'relevance',
          externalUrl: `https://app.relevanceai.com/agents/${cfg.relevanceRegion}/${cfg.relevanceProject}/${agentId}/${rc.id}`,
          externalUpdatedAt: rc.version,
          clientPhone: who.phone || prev?.clientPhone || '',
          clientName: who.name || prev?.clientName || (who.phone ? '' : rc.title.slice(0, 40)) || 'WhatsApp client',
          lineId: 'relevance',
          lineLabel: 'WhatsApp (Relevance AI)',
          staffName: d.settings.assistantName || 'AI assistant',
          staffRole: 'answered automatically',
          mode: 'ai',
          status: statusFrom(messages, d),
          lang: isArabic(messages.find((m) => m.from === 'client')?.text ?? '') ? 'AR' : 'EN',
          unread: (prev?.unread ?? 0) + newClient,
          lastAt: last.at || rc.updatedAt || new Date().toISOString(),
          createdAt: prev?.createdAt || messages[0].at || new Date().toISOString(),
          messages,
          seenIds: [],
        };
        await this.db.putConversation(conv);
        if (!prev) {
          void this.db.log({ level: 'info', text: `New WhatsApp chat${conv.clientName ? ` from ${conv.clientName}` : ''} answered by Relevance AI.`, convId: id });
        }
        changed++;
      }
      this.lastRun = { at: new Date().toISOString(), ok: true, detail: `${remote.length} chat${remote.length === 1 ? '' : 's'} checked.`, chats: remote.length };
      if (changed) this.lastRun.detail += ` ${changed} updated.`;
    } catch (e) {
      const msg = (e as Error).message;
      if (!this.lastRun || this.lastRun.ok) this.log('warning', `Could not read chats from Relevance AI: ${msg}`);
      this.lastRun = { at: new Date().toISOString(), ok: false, detail: msg, chats: 0 };
    } finally {
      this.busy = false;
    }
  }
}
