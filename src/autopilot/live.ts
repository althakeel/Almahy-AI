import { useEffect, useRef, useState } from 'react';
import { getSessionPassword } from '../auth';
import type { ConversationSummary, LiveEvent } from './types';

type Listener = (e: LiveEvent) => void;

const listeners = new Set<Listener>();
const statusListeners = new Set<(on: boolean) => void>();
let socket: WebSocket | null = null;
let connected = false;
let watching = '';
let retry = 500;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let latestList: ConversationSummary[] | null = null;

const setConnected = (on: boolean) => {
  if (connected === on) return;
  connected = on;
  statusListeners.forEach((fn) => fn(on));
};

const sendWatch = () => {
  if (connected && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'watch', id: watching }));
};

function connect() {
  clearTimeout(retryTimer);
  if (socket || !listeners.size) return;
  const pass = getSessionPassword();
  if (!pass) return;
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`);
  socket = ws;
  ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', pass }));
  ws.onmessage = (msg) => {
    let e: LiveEvent;
    try {
      e = JSON.parse(String(msg.data)) as LiveEvent;
    } catch {
      return;
    }
    if (e.type === 'ready') {
      retry = 500;
      setConnected(true);
      if (watching) sendWatch();
    }
    if (e.type === 'conversations') latestList = e.conversations;
    listeners.forEach((fn) => fn(e));
  };
  ws.onclose = (ev) => {
    if (socket !== ws) return;
    socket = null;
    setConnected(false);
    if (!listeners.size || ev.code === 4401) return;
    retryTimer = setTimeout(connect, retry);
    retry = Math.min(retry * 2, 15_000);
  };
  ws.onerror = () => ws.close();
}

function subscribe(fn: Listener) {
  listeners.add(fn);
  connect();
  if (connected && latestList) fn({ type: 'conversations', conversations: latestList });
  return () => {
    listeners.delete(fn);
    if (listeners.size) return;
    // Pages swap listeners on navigation; only close when nobody comes back.
    setTimeout(() => {
      if (listeners.size) return;
      clearTimeout(retryTimer);
      const ws = socket;
      socket = null;
      latestList = null;
      setConnected(false);
      ws?.close();
    }, 1000);
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !socket && listeners.size) {
      retry = 500;
      connect();
    }
  });
}

/** Listens to live updates. Returns whether the live connection is up. */
export function useLive(onEvent: (e: LiveEvent) => void): boolean {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const [on, setOn] = useState(connected);
  useEffect(() => {
    statusListeners.add(setOn);
    const off = subscribe((e) => handler.current(e));
    setOn(connected);
    return () => {
      statusListeners.delete(setOn);
      off();
    };
  }, []);
  return on;
}

/** Runs `fn` at most once per `ms` while live updates of these kinds keep arriving. */
export function useLiveRefresh(kinds: ('conversations' | 'activity' | 'training')[], fn: () => void, ms = 1500): boolean {
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const run = useRef(fn);
  run.current = fn;
  useEffect(() => () => clearTimeout(timer.current), []);
  return useLive((e) => {
    const kind = e.type === 'conversations' ? 'conversations' : e.type === 'changed' ? e.name : null;
    if (!kind || !kinds.includes(kind) || timer.current) return;
    timer.current = setTimeout(() => {
      timer.current = undefined;
      run.current();
    }, ms);
  });
}

/** Asks the server to push every change of this chat. */
export function useLiveChat(id: string | null | undefined) {
  useEffect(() => {
    if (!id) return;
    watching = id;
    sendWatch();
    return () => {
      if (watching !== id) return;
      watching = '';
      sendWatch();
    };
  }, [id]);
}
