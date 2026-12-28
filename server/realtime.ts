import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import type { Conversation, ConversationSummary, LiveEvent } from '../src/autopilot/types';
import { clientIp, rateLimiter } from './http';
import { onChange } from './storage';
import type { StateName, Storage } from './storage';

export const LIVE_PATH = '/api/ws';

export interface LiveSource {
  db: () => Storage;
  checkPass: (pass: string) => boolean;
  summary: (c: Conversation) => ConversationSummary | null;
}

interface Client {
  ws: WebSocket;
  authed: boolean;
  watch: string;
  alive: boolean;
}

/**
 * Pushes chat changes to open dashboards the moment they are saved.
 * Returns the handler for the HTTP server's "upgrade" event.
 */
export function createLive(source: LiveSource) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  const clients = new Set<Client>();
  const failedAuth = rateLimiter(10);
  const blocked = new Map<string, number>();
  const pending = new Map<StateName, Set<string> | null>();
  let flushTimer: ReturnType<typeof setTimeout> | undefined;
  let syncTimer: ReturnType<typeof setInterval> | undefined;
  let pingTimer: ReturnType<typeof setInterval> | undefined;

  const send = (c: Client, e: LiveEvent) => {
    if (c.ws.readyState === WebSocket.OPEN) c.ws.send(JSON.stringify(e));
  };

  const chats = async () => {
    const db = source.db();
    if (!db.cachedConversations()) await db.listConversations();
    return db.cachedConversations() ?? {};
  };

  const listOf = (all: Record<string, Conversation>) =>
    Object.values(all)
      .sort((a, b) => b.lastAt.localeCompare(a.lastAt))
      .map(source.summary)
      .filter((c): c is ConversationSummary => c !== null);

  const flush = async () => {
    flushTimer = undefined;
    const batch = new Map(pending);
    pending.clear();
    const open = [...clients].filter((c) => c.authed);
    if (!open.length) return;
    if (batch.has('conversations')) {
      const ids = batch.get('conversations');
      const all = await chats();
      const conversations = listOf(all);
      for (const c of open) {
        send(c, { type: 'conversations', conversations });
        if (c.watch && (!ids || ids.has(c.watch))) send(c, { type: 'conversation', id: c.watch, conversation: all[c.watch] ?? null });
      }
    }
    for (const name of ['activity', 'training'] as const) {
      if (batch.has(name)) for (const c of open) send(c, { type: 'changed', name });
    }
  };

  const stopListening = onChange((name, id) => {
    if (!clients.size) return;
    const ids = pending.get(name);
    if (!id) pending.set(name, null);
    else if (ids === undefined) pending.set(name, new Set([id]));
    else ids?.add(id);
    flushTimer ??= setTimeout(() => void flush().catch(() => undefined), 30);
  });

  const startTimers = () => {
    if (syncTimer) return;
    // Changes made by another copy of the server arrive through the shared files.
    syncTimer = setInterval(() => void source.db().sync().catch(() => undefined), 2000);
    pingTimer = setInterval(() => {
      for (const c of clients) {
        if (!c.alive) {
          c.ws.terminate();
          continue;
        }
        c.alive = false;
        c.ws.ping();
      }
    }, 20_000);
    syncTimer.unref?.();
    pingTimer.unref?.();
  };
  const stopTimers = () => {
    clearInterval(syncTimer);
    clearInterval(pingTimer);
    syncTimer = pingTimer = undefined;
  };

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const ip = clientIp(req);
    const c: Client = { ws, authed: false, watch: '', alive: true };
    clients.add(c);
    const authTimer = setTimeout(() => !c.authed && ws.close(4401, 'Not signed in'), 10_000);
    ws.on('pong', () => (c.alive = true));
    ws.on('error', () => ws.terminate());
    ws.on('close', () => {
      clearTimeout(authTimer);
      clients.delete(c);
      if (!clients.size) stopTimers();
    });
    ws.on('message', (raw) => {
      let m: { type?: unknown; pass?: unknown; id?: unknown };
      try {
        m = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!m || typeof m !== 'object') return;
      if (!c.authed) {
        if ((blocked.get(ip) ?? 0) > Date.now()) {
          ws.close(4429, 'Too many attempts');
          return;
        }
        if (m.type !== 'auth' || typeof m.pass !== 'string' || !source.checkPass(m.pass)) {
          if (!failedAuth(ip)) blocked.set(ip, Date.now() + 60_000);
          ws.close(4401, 'Not signed in');
          return;
        }
        c.authed = true;
        clearTimeout(authTimer);
        startTimers();
        send(c, { type: 'ready' });
        void source
          .db()
          .listConversations()
          .then(() => chats())
          .then((all) => {
            send(c, { type: 'conversations', conversations: listOf(all) });
            if (c.watch) send(c, { type: 'conversation', id: c.watch, conversation: all[c.watch] ?? null });
          })
          .catch(() => undefined);
        return;
      }
      if (m.type === 'watch') {
        c.watch = typeof m.id === 'string' ? m.id.slice(0, 200) : '';
        const id = c.watch;
        if (id) void chats().then((all) => send(c, { type: 'conversation', id, conversation: all[id] ?? null })).catch(() => undefined);
      }
    });
  });

  const upgrade = (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const path = new URL(req.url ?? '/', 'http://local').pathname;
    if (path !== LIVE_PATH) return false;
    if (clients.size >= 50) {
      socket.destroy();
      return true;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    return true;
  };

  const close = () => {
    stopListening();
    stopTimers();
    clearTimeout(flushTimer);
    for (const c of clients) c.ws.close(1012, 'Restarting');
    clients.clear();
  };

  return { upgrade, close };
}
