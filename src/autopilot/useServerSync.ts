import { useCallback, useEffect, useRef, useState } from 'react';
import type { TrainingStore } from '../training/store';
import type { AutopilotStatus } from './types';
import { autopilotApi } from './client';
import { useLiveRefresh } from './live';

const VERSION_KEY = 'almahy.server.version.v1';
const DIRTY_KEY = 'almahy.server.dirty.v1';
const STATUS_POLL_MS = 20_000;
const PUSH_DELAY_MS = 1500;

export type SyncState = 'connecting' | 'saving' | 'saved' | 'offline' | 'error';

export interface ServerSync {
  state: SyncState;
  error: string;
  version: number;
  savedAt?: string;
  status: AutopilotStatus | null;
  refreshStatus: () => void;
}

/**
 * Keeps the browser's training and the autopilot server in step:
 * edits are published automatically, and answers the server learned from staff come back.
 */
export function useServerSync(store: TrainingStore): ServerSync {
  const { data, importAll } = store;
  const [state, setState] = useState<SyncState>('connecting');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<AutopilotStatus | null>(null);
  const [savedAt, setSavedAt] = useState<string>();
  const [version, setVersion] = useState<number>(() => Number(localStorage.getItem(VERSION_KEY) ?? 0));

  const versionRef = useRef(version);
  const syncedJson = useRef<string | null>(null);
  const ready = useRef(false);
  const busy = useRef(false);
  const latest = useRef(data);
  latest.current = data;

  const setServerVersion = (v: number, at?: string) => {
    versionRef.current = v;
    setVersion(v);
    if (at) setSavedAt(at);
    localStorage.setItem(VERSION_KEY, String(v));
  };

  const push = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState('saving');
    let ok = false;
    try {
      const sent = latest.current;
      const file = await autopilotApi.putTraining(sent, versionRef.current);
      setServerVersion(file.version, file.updatedAt);
      syncedJson.current = JSON.stringify(sent);
      if (latest.current === sent) localStorage.removeItem(DIRTY_KEY);
      // Answers the server learned while this browser was behind.
      const have = new Set(latest.current.qas.map((q) => q.id));
      const missing = file.data?.qas.filter((q) => q.learned && !have.has(q.id)) ?? [];
      if (missing.length) importAll({ ...latest.current, qas: [...missing, ...latest.current.qas] });
      setError('');
      setState('saved');
      ok = true;
    } catch (e) {
      setError((e as Error).message);
      setState(/answer|connection/i.test((e as Error).message) ? 'offline' : 'error');
    } finally {
      busy.current = false;
    }
    // Edits made while this save was in flight.
    if (ok && JSON.stringify(latest.current) !== syncedJson.current) {
      setTimeout(() => void pushRef.current(), PUSH_DELAY_MS);
    }
  }, [importAll]);
  const pushRef = useRef(push);
  pushRef.current = push;

  const pull = useCallback(async () => {
    const file = await autopilotApi.getTraining();
    if (!file.data) return false;
    syncedJson.current = null;
    importAll(file.data);
    setServerVersion(file.version, file.updatedAt);
    return true;
  }, [importAll]);

  // First contact with the server.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const file = await autopilotApi.getTraining();
        if (cancelled) return;
        ready.current = true;
        const dirty = localStorage.getItem(DIRTY_KEY) === '1';
        if (!file.data || dirty) {
          await push();
        } else if (file.version !== versionRef.current) {
          syncedJson.current = null;
          importAll(file.data);
          setServerVersion(file.version, file.updatedAt);
          setState('saved');
        } else {
          syncedJson.current = JSON.stringify(latest.current);
          setSavedAt(file.updatedAt);
          setState('saved');
        }
      } catch (e) {
        if (cancelled) return;
        ready.current = true;
        setError((e as Error).message);
        setState('offline');
      }
    })();
    return () => {
      cancelled = true;
    };
    // Run once on sign-in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Publish edits shortly after they are made.
  useEffect(() => {
    if (!ready.current) return;
    const json = JSON.stringify(data);
    if (syncedJson.current === null) {
      syncedJson.current = json;
      return;
    }
    if (json === syncedJson.current) return;
    localStorage.setItem(DIRTY_KEY, '1');
    const t = setTimeout(push, PUSH_DELAY_MS);
    return () => clearTimeout(t);
  }, [data, push]);

  const refreshStatus = useCallback(() => {
    autopilotApi
      .status()
      .then(async (s) => {
        setStatus(s);
        const dirty = localStorage.getItem(DIRTY_KEY) === '1';
        if (!ready.current || busy.current) return;
        if (dirty) await pushRef.current();
        else if (s.trainingVersion > versionRef.current) await pull().catch(() => undefined);
      })
      .catch(() => setStatus(null));
  }, [pull]);

  useLiveRefresh(['conversations', 'training'], refreshStatus, 2000);

  useEffect(() => {
    refreshStatus();
    const t = setInterval(refreshStatus, STATUS_POLL_MS);
    return () => clearInterval(t);
  }, [refreshStatus]);

  return { state, error, version, savedAt, status, refreshStatus };
}
