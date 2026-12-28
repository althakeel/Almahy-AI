import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Env, ServerConfig } from './config';
import { googleReady, readConfig, recallReady, zoomReady } from './config';
import { checkMongo, mongoReady, readState, seedState, writeState } from './mongo';
import { teamGonePage, teamJoinPage, teamJoinedPage } from './teamPage';
import { RECALL_WEBHOOK_PATH, TEAM_JOIN_PATH, teamToken, checkRecall, fromRecallWebhook, recallWebhookToken, receptionistInstructions, scheduleReceptionist } from './recall';
import {
  describeConnections,
  openConnections,
  restoreConnections,
  savedConnections,
  sealConnections,
  updateConnections,
} from './connections';
import { uaeLocalIso } from './booking';
import { clientIp, rateLimiter, readJson, readRawBody, safeEqual, sendJson, sendText } from './http';
import {
  buildRelevanceAuth,
  callProvider,
  providerReady,
  relevanceBaseUrl,
} from './providers';
import { lineInfo, parseWebhook, verifySignature } from './whatsapp';
import {
  GREEN_WEBHOOK_PATH,
  fromGreenWebhook,
  greenReady,
  greenState,
  greenWebhookToken,
  setGreenWebhook,
  startGreenListener,
} from './greenapi';
import { MEETING_LINE } from './meetingPlanner';
import { checkImageKit, downloadStateFile, imageKitReady, uploadStateFile } from './imagekit';
import { accessToken as googleToken, busyTimes } from './google';
import { addSampleRows, readTrainingRows, setupSheet, sheetReady } from './sheets';
import { checkZoom, createMeeting } from './zoom';
import { RelevanceSync, agentUrl, listAgents, pushAgent, relevanceReady } from './relevance';
import { RelevanceInbox } from './relevanceInbox';
import { Storage, type StateName, type StateRemote } from './storage';
import { createLive } from './realtime';
import { cleanClients, clientBook, knownClients, callClientBrief, saveClientBook } from './clients';
import { Autopilot, withDefaults } from './autopilot';
import { TEAM_NAME, syncStaffNumbers, type AiProvider, type TrainingData } from '../src/training/store';
import type { ApiMessage } from '../src/training/ai';
import type { AutopilotStatus, Conversation, ConversationSummary } from '../src/autopilot/types';

type Next = (err?: unknown) => void;
export type ApiHandler = ((req: IncomingMessage, res: ServerResponse, next: Next) => void) & {
  live: ReturnType<typeof createLive>;
};

const instances = new Map<string, Autopilot>();

async function imageKitState(cfg: ServerConfig, name: StateName) {
  if (!imageKitReady(cfg)) return null;
  const raw = await downloadStateFile(cfg, `${name}.json`);
  if (!raw) return null;
  const parsed = JSON.parse(raw) as { updatedAt?: string; data?: unknown };
  if (!parsed || typeof parsed.updatedAt !== 'string' || parsed.data === undefined) return null;
  return { updatedAt: parsed.updatedAt, data: parsed.data };
}

/** Chats, training and the activity log live in MongoDB once it is connected, and in ImageKit until then. */
function remoteFor(getCfg: () => ServerConfig): StateRemote {
  return {
    async read(name: StateName) {
      const cfg = getCfg();
      if (!mongoReady(cfg)) return imageKitState(cfg, name);
      const saved = await readState(cfg, name);
      if (saved) return saved;
      const older = await imageKitState(cfg, name);
      if (older) await seedState(cfg, name, older.updatedAt, older.data);
      return older;
    },
    async write(name: StateName, updatedAt: string, data: unknown) {
      const cfg = getCfg();
      if (mongoReady(cfg)) return writeState(cfg, name, updatedAt, data);
      if (!imageKitReady(cfg)) return;
      await uploadStateFile(cfg, `${name}.json`, JSON.stringify({ updatedAt, data }));
    },
  };
}

function autopilotFor(getCfg: () => ServerConfig): Autopilot {
  const dir = getCfg().dataDir;
  let ap = instances.get(dir);
  if (!ap) {
    const cloud = Boolean(process.env.VERCEL) && (imageKitReady(getCfg()) || mongoReady(getCfg()));
    ap = new Autopilot(getCfg, new Storage(dir, remoteFor(getCfg), cloud));
    instances.set(dir, ap);
  }
  return ap;
}

const inboxes = new Map<string, RelevanceInbox>();
function relevanceInboxFor(ap: Autopilot, dir: string): RelevanceInbox {
  let s = inboxes.get(dir);
  if (!s) {
    s = new RelevanceInbox(ap.db, (level, text) => void ap.db.log({ level, text }));
    inboxes.set(dir, s);
  }
  return s;
}

const syncs = new Map<string, RelevanceSync>();
function relevanceSyncFor(ap: Autopilot, dir: string): RelevanceSync {
  let s = syncs.get(dir);
  if (!s) {
    s = new RelevanceSync((level, text) => void ap.db.log({ level, text }));
    syncs.set(dir, s);
  }
  return s;
}

function summary(c: Conversation): ConversationSummary {
  const { messages, seenIds: _s, pendingSlots: _p, meetingRecord: _m, meetingHistory: _h, ...rest } = c;
  const last = [...messages].reverse().find((m) => m.from !== 'system') ?? messages[messages.length - 1];
  const lastText = last?.media
    ? `${last.media.kind === 'pdf' ? 'PDF' : last.media.kind === 'video' ? 'Video' : 'Photo'}${last.text && last.text !== last.media.name ? `: ${last.text}` : ''}`
    : last?.text ?? '';
  const alert = [...messages]
    .reverse()
    .find((m) => m.from === 'system' && /notified on WhatsApp|could not be notified|Could not notify/.test(m.text));
  const staffAlert = !alert ? undefined : /notified on WhatsApp/.test(alert.text) ? 'sent' : 'missed';
  return { ...rest, lastText, lastFrom: last?.from ?? 'client', lastDelivered: last?.delivered, staffAlert };
}

function validTraining(d: unknown): d is TrainingData {
  const t = d as TrainingData;
  return !!t && typeof t === 'object' && Array.isArray(t.qas) && Array.isArray(t.docs) && !!t.settings;
}

function validMessages(messages: unknown): messages is ApiMessage[] {
  return (
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= 24 &&
    messages.every(
      (m: ApiMessage) =>
        m &&
        ['system', 'user', 'assistant'].includes(m.role) &&
        typeof m.content === 'string' &&
        m.content.length <= 80_000
    )
  );
}

/** Host environment plus the keys saved from the dashboard's Connections page (those win). */
function configFrom(env: Env): ServerConfig {
  const base = readConfig(env);
  return readConfig({ ...env, ...savedConnections(base.dataDir) });
}

const CLOUD_CONNECTIONS = 'connections.enc.json';

/** On Vercel the disk is temporary, so keys saved from the Connections page are kept encrypted in ImageKit. */
function cloudConnections(getEnv: () => Env) {
  let loadedAt = 0;
  let loading: Promise<void> | null = null;
  const host = () => readConfig(getEnv());
  const enabled = () => Boolean(process.env.VERCEL) && imageKitReady(host());
  return {
    async load(force = false) {
      if (!enabled()) return;
      if (!force && Date.now() - loadedAt < 10_000) return;
      loading ??= (async () => {
        const base = host();
        const sealed = await downloadStateFile(base, CLOUD_CONNECTIONS);
        let values: Record<string, string> = {};
        if (sealed) {
          try {
            values = openConnections(base.imagekit.privateKey, sealed);
          } catch {
            // The ImageKit key changed, so the old saved keys can no longer be opened.
          }
        }
        restoreConnections(base.dataDir, values);
        loadedAt = Date.now();
      })().finally(() => {
        loading = null;
      });
      await loading;
    },
    async save() {
      if (!enabled()) return;
      const base = host();
      await uploadStateFile(base, CLOUD_CONNECTIONS, sealConnections(base.imagekit.privateKey, savedConnections(base.dataDir)));
      loadedAt = Date.now();
    },
  };
}

/** The public address Green API should call. Preview deployments never take over WhatsApp. */
function liveOrigin(cfg: ServerConfig, req: IncomingMessage): string {
  if (!process.env.VERCEL || process.env.VERCEL_ENV !== 'production') return '';
  if (cfg.publicUrl) return cfg.publicUrl;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (/^[a-z0-9.-]+$/i.test(host) && !host.endsWith('.vercel.app')) return `https://${host}`;
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return domain ? `https://${domain}` : '';
}

export function createApiHandler(getEnv: () => Env): ApiHandler {
  const getConfig = () => configFrom(getEnv());
  const sharedKeys = cloudConnections(getEnv);
  let webhookQueue: Promise<unknown> = Promise.resolve();
  const loginLimit = rateLimiter(10);
  const apiLimit = rateLimiter(300);
  const chatLimit = rateLimiter(60);
  const simLimit = rateLimiter(30);

  const pollRelevance = async () => {
    const cfg = getConfig();
    if (!relevanceReady(cfg)) return;
    const ap = autopilotFor(getConfig);
    await relevanceInboxFor(ap, cfg.dataDir).sync(cfg, await ap.training());
  };
  // Vercel functions are short-lived, so the always-on WhatsApp listener stays on the local or cloud server.
  if (!process.env.VERCEL) {
    // The dev server reloads this module on every change; the previous copy's timer must stop, or stale copies keep
    // polling Relevance (hitting its rate limit) and saving chats from their own outdated memory.
    const timers = globalThis as { __almahyRelevancePoll?: ReturnType<typeof setInterval> };
    clearInterval(timers.__almahyRelevancePoll);
    timers.__almahyRelevancePoll = setInterval(() => void pollRelevance().catch(() => undefined), 15_000);
    timers.__almahyRelevancePoll.unref();
    const summaries = globalThis as { __almahyZoomSummaries?: ReturnType<typeof setInterval> };
    clearInterval(summaries.__almahyZoomSummaries);
    summaries.__almahyZoomSummaries = setInterval(
      () => void autopilotFor(getConfig).collectMeetingSummaries().catch(() => undefined),
      5 * 60_000
    );
    summaries.__almahyZoomSummaries.unref();
    const records = globalThis as { __almahyMeetingRecords?: ReturnType<typeof setInterval> };
    clearInterval(records.__almahyMeetingRecords);
    records.__almahyMeetingRecords = setInterval(
      () => void autopilotFor(getConfig).collectMeetingRecords().catch(() => undefined),
      60_000
    );
    records.__almahyMeetingRecords.unref();
    const approvals = globalThis as { __almahyApprovals?: ReturnType<typeof setInterval> };
    clearInterval(approvals.__almahyApprovals);
    approvals.__almahyApprovals = setInterval(() => void autopilotFor(getConfig).expireApprovals().catch(() => undefined), 20_000);
    approvals.__almahyApprovals.unref();

    startGreenListener(
      getConfig,
      (msg) => autopilotFor(getConfig).handleIncoming(msg),
      (level, text) => void autopilotFor(getConfig).db.log({ level, text })
    );
    void autopilotFor(getConfig).db.publishAll();
  }

  const handle = async (req: IncomingMessage, res: ServerResponse, next: Next) => {
    const url = new URL(req.url ?? '/', 'http://local');
    const path = url.pathname;
    if (!path.startsWith('/api/') && !path.startsWith('/webhook/')) return next();

    try {
      await sharedKeys.load();
    } catch {
      return sendJson(res, 503, { error: 'Connection settings could not be loaded. Please try again.' });
    }
    const cfg = getConfig();
    const ap = autopilotFor(getConfig);
    const method = req.method ?? 'GET';
    const ip = clientIp(req);

    /* Green API webhook: the live site answers WhatsApp without the office computer. */

    if (path === GREEN_WEBHOOK_PATH) {
      if (method !== 'POST') return sendText(res, 405, 'Method not allowed.');
      if (!greenReady(cfg)) return sendText(res, 503, 'Not configured.');
      const auth = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '').trim();
      if (!safeEqual(auth, greenWebhookToken(cfg))) return sendText(res, 401, 'Unauthorized.');
      let payload: unknown;
      try {
        payload = await readJson(req, 2_000_000);
      } catch {
        return sendText(res, 200, 'Ignored.');
      }
      const msg = fromGreenWebhook(cfg, payload);
      if (!msg) return sendText(res, 200, 'OK');
      // Green API waits up to three minutes, so the reply is finished before this request ends.
      const job = webhookQueue.then(async () => {
        await ap.db.refresh();
        try {
          await ap.db.deferred(async () => {
            await ap.expireApprovals().catch(() => undefined);
            await ap.handleIncoming(msg);
            await ap.collectMeetingRecords().catch(() => undefined);
          });
        } finally {
          await ap.db.flush();
        }
      });
      webhookQueue = job.catch(() => undefined);
      try {
        await job;
      } catch (e) {
        await ap.db.log({ level: 'error', text: `Could not process a WhatsApp message: ${(e as Error).message}` }).catch(() => undefined);
        // Green API sends it again in a minute; a message already recorded is not answered twice.
        return sendText(res, 503, 'Try again.');
      }
      return sendText(res, 200, 'OK');
    }

    /* Recall.ai reports who joins a Zoom call, so the AI receptionist can greet them. */

    if (path === RECALL_WEBHOOK_PATH || path === RECALL_WEBHOOK_PATH.slice(0, -1)) {
      if (method !== 'POST') return sendText(res, 405, 'Method not allowed.');
      if (!recallReady(cfg) || !safeEqual(url.searchParams.get('token') ?? '', recallWebhookToken(cfg))) {
        return sendText(res, 401, 'Unauthorized.');
      }
      const join = fromRecallWebhook(await readJson(req, 200_000).catch(() => null));
      if (join) {
        await ap.db.refresh().catch(() => undefined);
        await ap.receptionistJoin(join).catch(() => undefined);
        await ap.db.flush().catch(() => undefined);
      }
      return sendText(res, 200, 'OK');
    }

    /* The team member's own link to a Zoom meeting. */

    if (path === TEAM_JOIN_PATH) {
      const html = (status: number, body: string) => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.end(body);
      };
      if (!apiLimit(ip)) return html(429, teamGonePage('Too many requests. Wait a moment.'));
      const convId = url.searchParams.get('c') ?? '';
      const meetingId = url.searchParams.get('m') ?? '';
      if (!recallReady(cfg) || !safeEqual(url.searchParams.get('t') ?? '', teamToken(cfg, convId, meetingId))) {
        return html(403, teamGonePage('This team link is not valid.'));
      }
      await ap.db.refresh().catch(() => undefined);
      const conv = await ap.teamMeeting(convId, meetingId);
      if (!conv) return html(410, teamGonePage('This meeting has ended or was replaced by a new one.'));
      if (method === 'GET') {
        const staff = conv.staffName && conv.staffName !== TEAM_NAME ? conv.staffName : '';
        return html(200, teamJoinPage(conv.clientName || 'the client', staff));
      }
      if (method !== 'POST') return html(405, teamGonePage('Method not allowed.'));
      const raw = (await readRawBody(req, 2_000).catch(() => Buffer.alloc(0))).toString('utf8');
      let name = '';
      try {
        name = raw.startsWith('{') ? String((JSON.parse(raw) as { name?: unknown }).name ?? '') : new URLSearchParams(raw).get('name') ?? '';
      } catch {
        /* treated as empty */
      }
      name = name.replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!name) return html(400, teamJoinPage(conv.clientName || 'the client', ''));
      try {
        const joinUrl = await ap.teamJoin(convId, meetingId, name);
        await ap.db.flush().catch(() => undefined);
        return html(200, teamJoinedPage(joinUrl));
      } catch (e) {
        return html(410, teamGonePage((e as Error).message));
      }
    }

    /* WhatsApp webhook (called by Meta, protected by the verify token and the app secret signature) */

    if (path === '/webhook/whatsapp') {
      if (method === 'GET') {
        const mode = url.searchParams.get('hub.mode');
        const token = url.searchParams.get('hub.verify_token') ?? '';
        const challenge = url.searchParams.get('hub.challenge') ?? '';
        if (mode === 'subscribe' && cfg.whatsapp.verifyToken && safeEqual(token, cfg.whatsapp.verifyToken)) {
          await ap.db.log({ level: 'success', text: 'WhatsApp webhook verified by Meta.' });
          return sendText(res, 200, challenge);
        }
        return sendText(res, 403, 'Verification failed.');
      }
      if (method === 'POST') {
        let raw: Buffer;
        try {
          raw = await readRawBody(req, 2_000_000);
        } catch {
          return sendText(res, 413, 'Too large.');
        }
        if (!cfg.whatsapp.appSecret) {
          await ap.db.log({ level: 'error', text: 'WhatsApp message rejected: WHATSAPP_APP_SECRET is not set on the server.' });
          return sendText(res, 503, 'Not configured.');
        }
        const sig = req.headers['x-hub-signature-256'];
        if (!verifySignature(cfg, raw, Array.isArray(sig) ? sig[0] : sig)) {
          return sendText(res, 401, 'Invalid signature.');
        }
        // Meta expects a fast 200; processing continues in the background.
        sendText(res, 200, 'EVENT_RECEIVED');
        let body: unknown;
        try {
          body = JSON.parse(raw.toString('utf8'));
        } catch {
          return;
        }
        for (const msg of parseWebhook(body as Parameters<typeof parseWebhook>[0])) {
          ap.handleIncoming(msg).catch((e: Error) =>
            ap.db.log({ level: 'error', text: `Could not process a WhatsApp message: ${e.message}` })
          );
        }
        return;
      }
      return sendText(res, 405, 'Method not allowed.');
    }

    /* Sign-in check (the password is verified on the server, never shipped to the browser) */

    if (path === '/api/auth/check' && method === 'POST') {
      if (!loginLimit(ip)) return sendJson(res, 429, { error: 'Too many attempts. Wait a minute and try again.' });
      let body: { password?: unknown } = {};
      try {
        body = await readJson(req, 10_000);
      } catch {
        return sendJson(res, 400, { error: 'Invalid request.' });
      }
      const ok = typeof body.password === 'string' && safeEqual(body.password, cfg.password);
      if (!ok) return sendJson(res, 401, { error: 'Incorrect password.' });
      return sendJson(res, 200, { ok: true, defaultPassword: !cfg.passwordFromEnv });
    }

    if (!apiLimit(ip)) return sendJson(res, 429, { error: 'Too many requests. Wait a moment.' });
    const pass = req.headers['x-dashboard-pass'];
    if (typeof pass !== 'string' || !safeEqual(pass, cfg.password)) {
      return sendJson(res, 401, { error: 'Not signed in.' });
    }

    try {
      /* AI provider routes used by the Train AI page */

      if (path === '/api/ai/status' && method === 'GET') {
        return sendJson(res, 200, {
          configured: Boolean(cfg.openaiKey || cfg.geminiKey || cfg.relevanceKey),
          openai: Boolean(cfg.openaiKey),
          gemini: Boolean(cfg.geminiKey),
          relevance: Boolean(cfg.relevanceKey),
          relevanceRegion: cfg.relevanceRegion,
          relevanceProject: cfg.relevanceProject,
        });
      }

      if (path === '/api/ai/chat' && method === 'POST') {
        if (!chatLimit(ip)) return sendJson(res, 429, { error: 'Too many requests. Wait a moment and try again.' });
        const p = await readJson<{ provider?: unknown; model?: unknown; agentId?: unknown; messages?: unknown }>(req, 250_000);
        const provider: AiProvider =
          p.provider === 'gemini' || p.provider === 'relevance' || p.provider === 'openai'
            ? p.provider
            : cfg.geminiKey
            ? 'gemini'
            : cfg.openaiKey
            ? 'openai'
            : 'relevance';
        const model = typeof p.model === 'string' ? p.model.trim() : '';
        const agentId = typeof p.agentId === 'string' ? p.agentId.trim() : '';
        if ((model && !/^[A-Za-z0-9._:-]{1,64}$/.test(model)) || !validMessages(p.messages)) {
          return sendJson(res, 400, { error: 'The request was not valid.' });
        }
        if (!providerReady(cfg, provider)) {
          return sendJson(res, 503, { error: `${provider === 'gemini' ? 'Gemini' : provider === 'relevance' ? 'Relevance AI' : 'OpenAI'} is not connected on the server.` });
        }
        const r = await callProvider(cfg, provider, model, p.messages, agentId);
        return sendJson(res, 200, r);
      }

      if (path === '/api/ai/relevance/agents' && method === 'POST') {
        const body = await readJson<{ apiKey?: string; region?: string; projectId?: string }>(req, 50_000);
        const key = (body.apiKey || cfg.relevanceKey).trim();
        const region = (body.region || cfg.relevanceRegion).trim();
        const projectId = (body.projectId || cfg.relevanceProject).trim();
        if (!key) return sendJson(res, 503, { error: 'No Relevance AI API key found. Add RELEVANCE_API_KEY on the server or paste it here.' });
        const r = await fetch(`${relevanceBaseUrl(region)}/agents/list`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buildRelevanceAuth(key, projectId) },
          body: JSON.stringify({ page_size: 50 }),
          signal: AbortSignal.timeout(25_000),
        });
        const j = (await r.json().catch(() => ({}))) as {
          results?: { agent_id?: string; name?: string; description?: string; model?: string }[];
          error?: string;
          message?: string;
        };
        if (!r.ok) {
          return sendJson(res, 502, { error: j.error || j.message || `Relevance AI returned ${r.status}. Check the key, region and project ID.` });
        }
        const agents = (j.results ?? []).map((a) => ({
          id: a.agent_id ?? '',
          name: a.name || 'Unnamed Agent',
          description: a.description || '',
          model: a.model || '',
        }));
        return sendJson(res, 200, { agents, region, projectId });
      }

      if (path === '/api/ai/relevance/sync' && method === 'POST') {
        const body = await readJson<{
          apiKey?: string;
          region?: string;
          projectId?: string;
          agentId?: string;
          name?: string;
          systemPrompt?: string;
        }>(req, 250_000);
        const key = (body.apiKey || cfg.relevanceKey).trim();
        const region = (body.region || cfg.relevanceRegion).trim();
        const projectId = (body.projectId || cfg.relevanceProject).trim();
        if (!key) return sendJson(res, 503, { error: 'No Relevance AI API key found. Add RELEVANCE_API_KEY on the server or paste it here.' });
        const payload: Record<string, unknown> = {
          name: body.name || 'Almahy Legal Client Assistant',
          system_prompt: body.systemPrompt || '',
          description: 'Trained from the Almahy AI Management Dashboard (Arabic & English client assistant).',
        };
        if (body.agentId) payload.agent_id = body.agentId;
        const r = await fetch(`${relevanceBaseUrl(region)}/agents/upsert`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buildRelevanceAuth(key, projectId) },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(30_000),
        });
        const j = (await r.json().catch(() => ({}))) as { agent_id?: string; error?: string; message?: string };
        if (!r.ok) {
          return sendJson(res, 502, { error: j.error || j.message || `Relevance AI upsert failed (${r.status}).` });
        }
        const agentId = j.agent_id || body.agentId || '';
        return sendJson(res, 200, {
          ok: true,
          agentId,
          agentUrl: `https://app.relevanceai.com/notebook/${region}/${projectId}/${agentId}`,
          workforceUrl: `https://app.relevanceai.com/workspace/${region}/${projectId}?tab=workforces`,
        });
      }

      /* Connections (keys entered on the dashboard) */

      if (path === '/api/connections') {
        if (method === 'GET') {
          return sendJson(res, 200, { fields: describeConnections(getEnv(), cfg.dataDir) });
        }
        if (method === 'PUT') {
          const b = await readJson<{ values?: unknown }>(req, 100_000);
          if (!b.values || typeof b.values !== 'object') return sendJson(res, 400, { error: 'Nothing to save.' });
          await sharedKeys.load(true);
          updateConnections(cfg.dataDir, b.values as Record<string, unknown>);
          await sharedKeys.save();
          await ap.db.log({ level: 'info', text: `Connection settings updated: ${Object.keys(b.values).join(', ')}.` });
          const next = getConfig();
          const origin = liveOrigin(next, req);
          if (origin && greenReady(next) && Object.keys(b.values).some((k) => k.startsWith('GREENAPI_'))) {
            try {
              await setGreenWebhook(next, origin, true);
              await ap.db.log({ level: 'info', text: 'Green API connected: new WhatsApp messages are answered by the live website.' });
            } catch (e) {
              await ap.db.log({ level: 'warning', text: `Green API webhook was not set: ${(e as Error).message}` });
            }
          }
          return sendJson(res, 200, { fields: describeConnections(getEnv(), cfg.dataDir) });
        }
      }

      if (path === '/api/connections/google/test' && method === 'POST') {
        const results: { name: string; ok: boolean; detail: string }[] = [];
        if (!googleReady(cfg)) {
          return sendJson(res, 200, {
            results: [{ name: 'Google', ok: false, detail: 'Paste the service account JSON key first.' }],
          });
        }
        try {
          await googleToken(cfg);
          results.push({ name: 'Google sign-in', ok: true, detail: `Signed in as ${cfg.google.clientEmail}.` });
        } catch (e) {
          results.push({ name: 'Google sign-in', ok: false, detail: (e as Error).message });
          return sendJson(res, 200, { results });
        }
        if (cfg.google.sheetId) {
          try {
            const s = await setupSheet(cfg);
            results.push({
              name: 'Google Sheet',
              ok: true,
              detail: `"${s.title}" is ready.${s.created.length ? ` Added tabs: ${s.created.join(', ')}.` : ' All tabs were already there.'}`,
            });
          } catch (e) {
            results.push({ name: 'Google Sheet', ok: false, detail: (e as Error).message });
          }
        }
        const cals = Array.from(
          new Set([cfg.google.calendarId, ...(await ap.training()).whatsappRoutes.map((r) => r.calendarId ?? '')].filter(Boolean))
        );
        for (const cal of cals) {
          try {
            const now = new Date();
            await busyTimes(cfg, cal, now, new Date(now.getTime() + 3600_000));
            results.push({ name: `Calendar ${cal}`, ok: true, detail: 'Free and busy times can be read.' });
          } catch (e) {
            results.push({ name: `Calendar ${cal}`, ok: false, detail: (e as Error).message });
          }
        }
        return sendJson(res, 200, { results });
      }

      if (path === '/api/connections/google/training' && method === 'POST') {
        if (!sheetReady(cfg)) return sendJson(res, 400, { error: 'Connect Google and add the sheet link first.' });
        return sendJson(res, 200, { qas: await readTrainingRows(cfg) });
      }

      if (path === '/api/connections/google/samples' && method === 'POST') {
        if (!sheetReady(cfg)) return sendJson(res, 400, { error: 'Connect Google and add the sheet link first.' });
        const r = await addSampleRows(cfg);
        if (r.added.length) await ap.db.log({ level: 'info', text: `Sample rows added to the Google Sheet: ${r.added.join(', ')}.` });
        return sendJson(res, 200, r);
      }

      if (path === '/api/connections/relevance/test' && method === 'POST') {
        const sync = relevanceSyncFor(ap, cfg.dataDir);
        const agentId = (await ap.training()).settings.relevanceAgentId;
        if (!relevanceReady(cfg)) {
          return sendJson(res, 200, { ok: false, detail: 'Paste the Relevance AI API key first.', agents: [], agentId, lastSync: null });
        }
        try {
          const agents = await listAgents(cfg);
          return sendJson(res, 200, {
            ok: true,
            detail: `Connected. ${agents.length} agent${agents.length === 1 ? '' : 's'} in this project.`,
            agents,
            agentId,
            agentUrl: agentId ? agentUrl(cfg, agentId) : '',
            lastSync: sync.lastSync,
          });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: (e as Error).message, agents: [], agentId, lastSync: sync.lastSync });
        }
      }

      if (path === '/api/connections/relevance/push' && method === 'POST') {
        if (!relevanceReady(cfg)) return sendJson(res, 400, { error: 'Paste the Relevance AI API key first.' });
        const b = await readJson<{ agentId?: unknown }>(req, 10_000);
        const data = await ap.training();
        const target = typeof b.agentId === 'string' ? b.agentId.trim() : data.settings.relevanceAgentId;
        const id = await pushAgent(cfg, data, target);
        if (id && id !== data.settings.relevanceAgentId) {
          await ap.db.setTraining({ ...data, settings: { ...data.settings, relevanceAgentId: id } });
        }
        const sync = relevanceSyncFor(ap, cfg.dataDir);
        sync.lastSync = { at: new Date().toISOString(), ok: true, detail: 'Relevance agent has the latest training.' };
        await ap.db.log({ level: 'info', text: `${target ? 'Updated' : 'Created'} the Relevance AI WhatsApp agent with the latest training.` });
        return sendJson(res, 200, { agentId: id, agentUrl: agentUrl(cfg, id), created: !target, lastSync: sync.lastSync });
      }

      if (path === '/api/connections/zoom/test' && method === 'POST') {
        if (!zoomReady(cfg)) {
          return sendJson(res, 200, { ok: false, detail: 'Enter the Account ID, Client ID and Client Secret first.' });
        }
        try {
          return sendJson(res, 200, { ok: true, detail: await checkZoom(cfg) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: (e as Error).message });
        }
      }

      if (path === '/api/connections/mongo/test' && method === 'POST') {
        if (!mongoReady(cfg)) return sendJson(res, 200, { ok: false, detail: 'Enter the MongoDB database password first.' });
        try {
          await checkMongo(cfg);
          const moved = await ap.moveTranscriptsToMongo();
          if (moved) await ap.db.flush();
          const detail = await checkMongo(cfg);
          return sendJson(res, 200, { ok: true, detail: moved ? `${detail} ${moved} moved from the chats.` : detail });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: (e as Error).message });
        }
      }

      if (path === '/api/connections/recall/test' && method === 'POST') {
        if (!recallReady(cfg)) return sendJson(res, 200, { ok: false, detail: 'Enter the Recall.ai API key first.' });
        try {
          return sendJson(res, 200, { ok: true, detail: await checkRecall(cfg) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: (e as Error).message });
        }
      }

      // Starts a Zoom call now with the AI receptionist in it, so staff can talk to it before clients do.
      if (path === '/api/connections/recall/try' && method === 'POST') {
        if (!zoomReady(cfg)) return sendJson(res, 400, { error: 'Connect Zoom first.' });
        if (!recallReady(cfg)) return sendJson(res, 400, { error: 'Save the Recall.ai API key first.' });
        const data = withDefaults((await ap.db.getTraining()).data);
        const now = Date.now();
        const m = await createMeeting(cfg, 'Almahy AI receptionist: test call (safe to delete)', uaeLocalIso(now), 30, true);
        const route = data.whatsappRoutes.find((r) => r.enabled);
        const at = new Date(now).toISOString();
        const fake: Conversation = {
          id: 'receptionist-test',
          clientPhone: '',
          clientName: 'Test client',
          lineId: 'test',
          lineLabel: route?.label ?? 'WhatsApp',
          staffName: route?.staffName ?? 'the lawyer',
          staffRole: route?.staffRole ?? '',
          mode: 'ai',
          status: 'booked',
          lang: 'EN',
          unread: 0,
          lastAt: at,
          createdAt: at,
          messages: [{ id: 't1', from: 'client', text: 'Hello, I would like a consultation about a rental dispute.', at }],
          seenIds: [],
          test: true,
        };
        const botId = await scheduleReceptionist(cfg, {
          meetingUrl: m.joinUrl,
          startMs: now,
          botName: `${data.settings.assistantName} (AI)`,
          instructions: receptionistInstructions(data, fake, 'now', { clientCheck: callClientBrief(fake, await knownClients(cfg)) }),
          convId: fake.id,
        });
        await ap.db.log({ level: 'info', text: 'AI receptionist test call started from the Connections page.' });
        return sendJson(res, 200, { joinUrl: m.joinUrl, botId });
      }

      if (path === '/api/connections/imagekit/test' && method === 'POST') {
        if (!imageKitReady(cfg)) {
          return sendJson(res, 200, { ok: false, detail: 'Enter the ImageKit private key and URL endpoint first.' });
        }
        try {
          return sendJson(res, 200, { ok: true, detail: await checkImageKit(cfg) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: (e as Error).message });
        }
      }

      if (path === '/api/connections/greenapi/test' && method === 'POST') {
        if (!greenReady(cfg)) {
          return sendJson(res, 200, { ok: false, detail: 'Enter the Instance ID and API token first.' });
        }
        try {
          const { state, phone } = await greenState(cfg);
          if (state === 'authorized') {
            const origin = liveOrigin(cfg, req);
            if (origin) {
              await setGreenWebhook(cfg, origin).catch((e: Error) =>
                ap.db.log({ level: 'warning', text: `Green API webhook was not set: ${e.message}` })
              );
            }
            return sendJson(res, 200, {
              ok: true,
              detail: `Connected${phone ? `: WhatsApp +${phone} is linked` : ''}. New messages are answered within seconds.`,
            });
          }
          return sendJson(res, 200, {
            ok: false,
            detail:
              state === 'notAuthorized'
                ? 'The keys work, but WhatsApp is not linked yet: open the instance in console.green-api.com and scan its QR code with WhatsApp on the firm\'s phone (Settings → Linked devices → Link a device).'
                : `Green API instance state: ${state}. Open console.green-api.com to check it.`,
          });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: (e as Error).message });
        }
      }

      if (path === '/api/connections/zoom/test-meeting' && method === 'POST') {
        if (!zoomReady(cfg)) return sendJson(res, 400, { error: 'Connect Zoom first.' });
        const start = Date.now() + 24 * 3600_000;
        const rounded = start - (start % (30 * 60_000));
        const m = await createMeeting(cfg, 'Almahy AI: connection test (safe to delete)', uaeLocalIso(rounded), 30);
        await ap.db.log({ level: 'success', text: 'Zoom test meeting created from the Connections page.' });
        return sendJson(res, 200, { joinUrl: m.joinUrl, id: m.id });
      }

      /* Autopilot */

      if (path === '/api/autopilot/status' && method === 'GET') {
        if (process.env.VERCEL) await ap.expireApprovals().catch(() => undefined);
        const t = await ap.db.getTraining();
        const data = withDefaults(t.data);
        const convs = (await ap.db.listConversations()).filter((c) => !c.test);
        const today = new Date().toISOString().slice(0, 10);
        const origin =
          cfg.publicUrl ||
          `${(req.headers['x-forwarded-proto'] as string) || 'http'}://${req.headers['x-forwarded-host'] || req.headers.host}`;
        const status: AutopilotStatus = {
          serverTime: new Date().toISOString(),
          enabled: data.settings.autopilotEnabled,
          trainingVersion: t.version,
          trainingUpdatedAt: t.updatedAt || undefined,
          ai: {
            openai: Boolean(cfg.openaiKey),
            gemini: Boolean(cfg.geminiKey),
            relevance: Boolean(cfg.relevanceKey),
            provider: data.settings.aiEnabled && providerReady(cfg, data.settings.aiProvider) ? data.settings.aiProvider : '',
          },
          relevanceAgent: relevanceReady(cfg) && Boolean(data.settings.relevanceAgentId),
          whatsapp: {
            token: Boolean(cfg.whatsapp.token),
            verifyToken: Boolean(cfg.whatsapp.verifyToken),
            appSecret: Boolean(cfg.whatsapp.appSecret),
            staffTemplate: Boolean(cfg.whatsapp.staffTemplate),
            greenApi: greenReady(cfg),
            lines: data.whatsappRoutes
              .filter((r) => r.enabled && r.phoneNumberId)
              .map((r) => ({ label: r.label, phoneNumberId: r.phoneNumberId ?? '' })),
          },
          google: googleReady(cfg) && Boolean(cfg.google.calendarId || data.whatsappRoutes.some((r) => r.calendarId)),
          sheet: sheetReady(cfg),
          zoom: zoomReady(cfg),
          recall: recallReady(cfg),
          imagekit: imageKitReady(cfg),
          publicUrl: cfg.publicUrl,
          webhookUrl: `${origin}/webhook/whatsapp`,
          counts: {
            conversations: convs.length,
            needsStaff: convs.filter((c) => c.status === 'needs_staff').length,
            aiHandled: convs.filter((c) => c.status === 'ai').length,
            booked: convs.filter((c) => c.status === 'booked').length,
            today: convs.filter((c) => c.lastAt.startsWith(today)).length,
          },
        };
        return sendJson(res, 200, status);
      }

      if (path === '/api/autopilot/training') {
        if (method === 'GET') return sendJson(res, 200, await ap.db.getTraining());
        if (method === 'PUT') {
          const body = await readJson<{ data?: unknown; baseVersion?: unknown }>(req, 25_000_000);
          if (!validTraining(body.data)) return sendJson(res, 400, { error: 'Training data is not valid.' });
          const cur = await ap.db.getTraining();
          let data = body.data;
          // The dashboard was behind: keep answers the server learned meanwhile.
          if (typeof body.baseVersion === 'number' && body.baseVersion < cur.version && cur.data) {
            const have = new Set(data.qas.map((q) => q.id));
            const learned = cur.data.qas.filter((q) => q.learned && !have.has(q.id));
            if (learned.length) data = { ...data, qas: [...learned, ...data.qas] };
          }
          const saved = await ap.db.setTraining({
            ...data,
            whatsappRoutes: syncStaffNumbers(data.whatsappRoutes ?? []),
          });
          await ap.refreshStaffPhones(saved.data ?? data);
          relevanceSyncFor(ap, cfg.dataDir).schedule(cfg, saved.data ?? data);
          return sendJson(res, 200, saved);
        }
      }

      if (path === '/api/autopilot/conversations' && method === 'GET') {
        const list = (await ap.db.listConversations()).filter((c) => c.lineId !== MEETING_LINE);
        return sendJson(res, 200, { conversations: list.map(summary) });
      }

      const fileMatch = path.match(/^\/api\/autopilot\/files\/([^/]+)$/);
      if (fileMatch && method === 'GET') {
        const saved = await ap.chatFile(decodeURIComponent(fileMatch[1]));
        if (!saved) return sendJson(res, 404, { error: 'File not found.' });
        res.statusCode = 200;
        res.setHeader('Content-Type', saved.media.mime || 'application/octet-stream');
        res.setHeader('Content-Length', saved.bytes.length);
        res.setHeader('Content-Disposition', `inline; filename="${saved.media.name.replace(/"/g, '')}"`);
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.end(saved.bytes);
        return;
      }

      const convMatch = path.match(/^\/api\/autopilot\/conversations\/([^/]+)(?:\/(reply|file|mode|seen|zoom|approval))?$/);
      if (convMatch) {
        const id = decodeURIComponent(convMatch[1]);
        const action = convMatch[2];
        if (!action && method === 'GET') {
          const c = await ap.db.getConversation(id);
          return c ? sendJson(res, 200, c) : sendJson(res, 404, { error: 'Conversation not found.' });
        }
        if (!action && method === 'DELETE') {
          await ap.db.deleteConversation(id);
          return sendJson(res, 200, { ok: true });
        }
        if (action === 'reply' && method === 'POST') {
          const b = await readJson<{ text?: unknown; learn?: unknown }>(req, 20_000);
          if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > 4000) {
            return sendJson(res, 400, { error: 'Write a reply (up to 4000 characters).' });
          }
          return sendJson(res, 200, await ap.staffReply(id, b.text, b.learn !== false));
        }
        if (action === 'file' && method === 'POST') {
          const mime = String(req.headers['content-type'] ?? '').split(';')[0].trim();
          const name = decodeURIComponent(String(req.headers['x-file-name'] ?? 'file'));
          const caption = decodeURIComponent(String(req.headers['x-caption'] ?? ''));
          if (caption.length > 1000) return sendJson(res, 400, { error: 'The caption is too long.' });
          try {
            const bytes = await readRawBody(req, 20 * 1024 * 1024);
            return sendJson(res, 200, await ap.staffSendFile(id, bytes, mime, name, caption));
          } catch (e) {
            const message = (e as Error).message === 'too_large' ? 'That file is larger than 20 MB.' : (e as Error).message;
            return sendJson(res, 400, { error: message });
          }
        }
        if (action === 'mode' && method === 'POST') {
          const b = await readJson<{ mode?: unknown }>(req, 2_000);
          if (b.mode !== 'ai' && b.mode !== 'staff') return sendJson(res, 400, { error: 'Mode must be ai or staff.' });
          return sendJson(res, 200, await ap.setMode(id, b.mode));
        }
        if (action === 'zoom' && method === 'POST') {
          const b = await readJson<{ startAt?: unknown; ai?: unknown }>(req, 2_000);
          let startMs: number | undefined;
          if (b.startAt != null && b.startAt !== '') {
            startMs = typeof b.startAt === 'string' ? Date.parse(b.startAt) : NaN;
            if (!Number.isFinite(startMs) || startMs < Date.now() - 60_000 || startMs > Date.now() + 90 * 86400_000) {
              return sendJson(res, 400, { error: 'Pick a time in the next 90 days.' });
            }
          }
          try {
            return sendJson(res, 200, await ap.startZoom(id, { startMs, ai: typeof b.ai === 'boolean' ? b.ai : undefined }));
          } catch (e) {
            return sendJson(res, 400, { error: (e as Error).message });
          }
        }
        if (action === 'approval' && method === 'POST') {
          const b = await readJson<{ decision?: unknown }>(req, 2_000);
          if (b.decision !== 'approve' && b.decision !== 'decline') {
            return sendJson(res, 400, { error: 'Decision must be approve or decline.' });
          }
          return sendJson(res, 200, await ap.resolveApproval(id, b.decision, 'from the dashboard'));
        }
        if (action === 'seen' && method === 'POST') {
          await ap.markSeen(id);
          return sendJson(res, 200, { ok: true });
        }
      }

      if (path === '/api/autopilot/meetings' && method === 'GET') {
        if (process.env.VERCEL) {
          await ap.collectMeetingRecords().catch(() => undefined);
          await ap.db.flush().catch(() => undefined);
        }
        return sendJson(res, 200, { meetings: await ap.meetings() });
      }

      if (path === '/api/clients' && method === 'GET') {
        try {
          return sendJson(res, 200, await clientBook(cfg, true));
        } catch (e) {
          return sendJson(res, 500, { error: (e as Error).message });
        }
      }

      if (path === '/api/clients' && method === 'PUT') {
        const b = await readJson<{ clients?: unknown; source?: unknown }>(req, 4_000_000);
        const clients = cleanClients(b.clients);
        if (!clients.length) return sendJson(res, 400, { error: 'No clients were found in that spreadsheet.' });
        const source = typeof b.source === 'string' ? b.source.slice(0, 200) : '';
        const book = await saveClientBook(cfg, clients, source);
        await ap.db.log({ level: 'success', text: `Imported ${clients.length} confidential client records.` });
        return sendJson(res, 200, book);
      }

      if (path === '/api/autopilot/meetings/transcript' && method === 'POST') {
        const b = await readJson<{ convId?: unknown; zoomMeetingId?: unknown }>(req, 2_000);
        if (typeof b.convId !== 'string' || typeof b.zoomMeetingId !== 'string') return sendJson(res, 400, { error: 'Pick a meeting.' });
        try {
          const record = await ap.meetingTranscript(b.convId, b.zoomMeetingId);
          await ap.db.flush();
          return sendJson(res, 200, { record });
        } catch (e) {
          return sendJson(res, 400, { error: (e as Error).message });
        }
      }

      if (path === '/api/autopilot/meetings/receptionist' && method === 'POST') {
        const b = await readJson<{ convId?: unknown; botId?: unknown }>(req, 2_000);
        if (typeof b.convId !== 'string' || !b.convId) return sendJson(res, 400, { error: 'Pick a meeting.' });
        try {
          await ap.addReceptionist(b.convId, typeof b.botId === 'string' && b.botId ? b.botId : undefined);
          await ap.db.flush();
          return sendJson(res, 200, { meetings: await ap.meetings() });
        } catch (e) {
          return sendJson(res, 400, { error: (e as Error).message });
        }
      }

      if (path === '/api/autopilot/meetings/plan' && method === 'POST') {
        const b = await readJson<{ text?: unknown; draft?: unknown }>(req, 40_000);
        if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > 4000) {
          return sendJson(res, 400, { error: 'Tell the AI who the meeting is with and what it is about.' });
        }
        return sendJson(res, 200, await ap.planMeeting(b.text.trim(), b.draft ?? undefined));
      }

      if (path === '/api/autopilot/meetings' && method === 'POST') {
        const b = await readJson<{ draft?: unknown; sendWhatsApp?: unknown; ai?: unknown }>(req, 40_000);
        try {
          const result = await ap.createPlannedMeeting(b.draft, b.sendWhatsApp === true, typeof b.ai === 'boolean' ? b.ai : undefined);
          await ap.db.flush();
          return sendJson(res, 200, result);
        } catch (e) {
          return sendJson(res, 400, { error: (e as Error).message });
        }
      }

      if (path === '/api/autopilot/activity' && method === 'GET') {
        return sendJson(res, 200, { activity: await ap.db.activity(150) });
      }

      if (path === '/api/autopilot/simulate' && method === 'POST') {
        if (!simLimit(ip)) return sendJson(res, 429, { error: 'Too many test messages. Wait a moment.' });
        const b = await readJson<{ text?: unknown; phone?: unknown; name?: unknown; routeId?: unknown }>(req, 20_000);
        if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > 4000) {
          return sendJson(res, 400, { error: 'Type a test message.' });
        }
        const data = await ap.training();
        const route = data.whatsappRoutes.find((r) => r.id === b.routeId);
        const phone = typeof b.phone === 'string' && /^\d{6,15}$/.test(b.phone) ? b.phone : '971500000000';
        const conv = await ap.handleIncoming(
          {
            lineId: `test-${route?.phoneNumberId || route?.id || 'line'}`,
            from: phone,
            name: typeof b.name === 'string' ? b.name.slice(0, 60) : 'Test client',
            messageId: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            type: 'text',
            text: b.text,
          },
          { test: true }
        );
        return sendJson(res, 200, conv);
      }

      if (path === '/api/autopilot/check' && method === 'POST') {
        const data = await ap.training();
        const results: { name: string; ok: boolean; detail: string }[] = [];
        const s = data.settings;

        if (s.aiEnabled && providerReady(cfg, s.aiProvider)) {
          try {
            const r = await callProvider(
              cfg,
              s.aiProvider,
              s.aiProvider === 'gemini' ? s.geminiModel : s.aiProvider === 'relevance' ? s.relevanceAgentId : s.aiModel,
              [{ role: 'user', content: 'Reply with the single word OK.' }],
              s.relevanceAgentId
            );
            results.push({ name: 'AI', ok: true, detail: `${r.provider} (${r.model}) answered.` });
          } catch (e) {
            results.push({ name: 'AI', ok: false, detail: (e as Error).message });
          }
        } else {
          results.push({ name: 'AI', ok: false, detail: 'AI is off or its key is not set on the server. Taught answers only.' });
        }

        if (!cfg.whatsapp.token) {
          results.push({ name: 'WhatsApp', ok: false, detail: 'WHATSAPP_TOKEN is not set.' });
        } else {
          const lines = data.whatsappRoutes.filter((r) => r.enabled && r.phoneNumberId);
          if (!lines.length) results.push({ name: 'WhatsApp', ok: false, detail: 'No line has a Phone number ID yet (Train AI → WhatsApp lines).' });
          for (const l of lines) {
            try {
              const info = await lineInfo(cfg, l.phoneNumberId!);
              results.push({ name: `WhatsApp · ${l.label}`, ok: true, detail: `${info.name || 'Line'} ${info.number}`.trim() });
            } catch (e) {
              results.push({ name: `WhatsApp · ${l.label}`, ok: false, detail: (e as Error).message });
            }
          }
          if (!cfg.whatsapp.appSecret || !cfg.whatsapp.verifyToken) {
            results.push({ name: 'WhatsApp webhook', ok: false, detail: 'Set WHATSAPP_APP_SECRET and WHATSAPP_VERIFY_TOKEN.' });
          }
        }

        if (!googleReady(cfg)) {
          results.push({ name: 'Google Calendar', ok: false, detail: 'Service account not set (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY).' });
        } else {
          const cals = Array.from(
            new Set([cfg.google.calendarId, ...data.whatsappRoutes.map((r) => r.calendarId ?? '')].filter(Boolean))
          );
          if (!cals.length) results.push({ name: 'Google Calendar', ok: false, detail: 'No calendar ID set (GOOGLE_CALENDAR_ID or per line).' });
          for (const cal of cals) {
            try {
              const now = new Date();
              await busyTimes(cfg, cal, now, new Date(now.getTime() + 3600_000));
              results.push({ name: `Calendar · ${cal}`, ok: true, detail: 'Readable.' });
            } catch (e) {
              results.push({ name: `Calendar · ${cal}`, ok: false, detail: (e as Error).message });
            }
          }
        }

        if (!zoomReady(cfg)) {
          results.push({ name: 'Zoom', ok: false, detail: 'Set ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID and ZOOM_CLIENT_SECRET.' });
        } else {
          try {
            results.push({ name: 'Zoom', ok: true, detail: await checkZoom(cfg) });
          } catch (e) {
            results.push({ name: 'Zoom', ok: false, detail: (e as Error).message });
          }
        }
        return sendJson(res, 200, { results });
      }

      return sendJson(res, 404, { error: 'Not found.' });
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'too_large') return sendJson(res, 413, { error: 'The request is too large.' });
      if (e instanceof SyntaxError) return sendJson(res, 400, { error: 'The request was not valid.' });
      return sendJson(res, 502, { error: msg || 'Server error.' });
    }
  };

  const handler = (req: IncomingMessage, res: ServerResponse, next: Next) => {
    handle(req, res, next).catch((e) => {
      if (!res.headersSent) sendJson(res, 500, { error: (e as Error).message || 'Server error.' });
    });
  };
  const live = createLive({
    db: () => autopilotFor(getConfig).db,
    checkPass: (pass) => safeEqual(pass, getConfig().password),
    summary: (c) => (c.lineId === MEETING_LINE ? null : summary(c)),
  });
  return Object.assign(handler, { live });
}
