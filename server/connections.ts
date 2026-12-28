import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Env } from './config';

/**
 * Keys staff can set from the dashboard's Connections page.
 * Stored in DATA_DIR/connections.json (owner-only file); values of secret keys are never sent back to the browser.
 * A value saved here takes priority over the same variable set on the host.
 */
export const CONNECTION_KEYS = {
  OPENAI_API_KEY: { secret: true },
  OPENAI_MODEL: { secret: false },
  OPENAI_BASE_URL: { secret: false },
  GEMINI_API_KEY: { secret: true },
  RELEVANCE_API_KEY: { secret: true },
  RELEVANCE_REGION: { secret: false },
  RELEVANCE_PROJECT_ID: { secret: false },
  WHATSAPP_TOKEN: { secret: true },
  WHATSAPP_APP_SECRET: { secret: true },
  WHATSAPP_VERIFY_TOKEN: { secret: true },
  WHATSAPP_BUSINESS_ACCOUNT_ID: { secret: false },
  WHATSAPP_STAFF_TEMPLATE: { secret: false },
  WHATSAPP_STAFF_TEMPLATE_LANG: { secret: false },
  GREENAPI_URL: { secret: false },
  GREENAPI_ID_INSTANCE: { secret: false },
  GREENAPI_TOKEN: { secret: true },
  GOOGLE_SERVICE_ACCOUNT_EMAIL: { secret: false },
  GOOGLE_PRIVATE_KEY: { secret: true },
  GOOGLE_CALENDAR_ID: { secret: false },
  GOOGLE_SHEET_ID: { secret: false },
  ZOOM_ACCOUNT_ID: { secret: false },
  ZOOM_CLIENT_ID: { secret: false },
  ZOOM_CLIENT_SECRET: { secret: true },
  ZOOM_USER_ID: { secret: false },
  RECALL_API_KEY: { secret: true },
  RECALL_REGION: { secret: false },
  IMAGEKIT_PUBLIC_KEY: { secret: false },
  IMAGEKIT_PRIVATE_KEY: { secret: true },
  IMAGEKIT_URL_ENDPOINT: { secret: false },
  IMAGEKIT_ID: { secret: false },
  MONGODB_URI: { secret: true },
  MONGODB_PASSWORD: { secret: true },
  PUBLIC_URL: { secret: false },
} as const;

export type ConnectionKey = keyof typeof CONNECTION_KEYS;

export interface ConnectionField {
  key: ConnectionKey;
  set: boolean;
  source: 'dashboard' | 'server' | '';
  /** Full value for non-secret keys, last 4 characters for secrets. */
  preview: string;
}

const cache = new Map<string, Record<string, string>>();
const file = (dir: string) => join(dir, 'connections.json');

export function savedConnections(dataDir: string): Record<string, string> {
  let saved = cache.get(dataDir);
  if (!saved) {
    try {
      saved = JSON.parse(readFileSync(file(dataDir), 'utf8')) as Record<string, string>;
    } catch {
      saved = {};
    }
    cache.set(dataDir, saved);
  }
  return saved;
}

export function updateConnections(dataDir: string, values: Record<string, unknown>): void {
  const next = { ...savedConnections(dataDir) };
  for (const [k, v] of Object.entries(values)) {
    if (!(k in CONNECTION_KEYS)) continue;
    if (v === null || v === undefined || (typeof v === 'string' && !v.trim())) {
      delete next[k];
    } else if (typeof v === 'string' && v.length <= 10_000) {
      next[k] = v.trim();
    }
  }
  mkdirSync(dataDir, { recursive: true });
  const target = file(dataDir);
  const tmp = `${target}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 });
  renameSync(tmp, target);
  try {
    chmodSync(target, 0o600);
  } catch {
    /* not supported on this file system */
  }
  cache.set(dataDir, next);
}

/** Replaces the keys held in memory with a copy restored from shared storage. */
export function restoreConnections(dataDir: string, values: Record<string, unknown>): void {
  const next: Record<string, string> = {};
  for (const [k, v] of Object.entries(values)) {
    if (k in CONNECTION_KEYS && typeof v === 'string' && v.trim()) next[k] = v.trim();
  }
  cache.set(dataDir, next);
}

const sealKey = (secret: string) => createHash('sha256').update(`almahy-connections:${secret}`).digest();

/** Encrypts saved keys so they can live in shared storage on hosts without a permanent disk. */
export function sealConnections(secret: string, values: Record<string, string>): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', sealKey(secret), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(values), 'utf8'), cipher.final()]);
  return JSON.stringify({
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    body: body.toString('base64'),
  });
}

export function openConnections(secret: string, sealed: string): Record<string, string> {
  const { iv, tag, body } = JSON.parse(sealed) as { iv: string; tag: string; body: string };
  const decipher = createDecipheriv('aes-256-gcm', sealKey(secret), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  const plain = Buffer.concat([decipher.update(Buffer.from(body, 'base64')), decipher.final()]);
  return JSON.parse(plain.toString('utf8')) as Record<string, string>;
}

export function describeConnections(env: Env, dataDir: string): ConnectionField[] {
  const saved = savedConnections(dataDir);
  return (Object.keys(CONNECTION_KEYS) as ConnectionKey[]).map((key) => {
    const fromDash = saved[key]?.trim() ?? '';
    const fromEnv = env[key]?.trim() ?? '';
    const value = fromDash || fromEnv;
    const secret = CONNECTION_KEYS[key].secret;
    return {
      key,
      set: Boolean(value),
      source: fromDash ? 'dashboard' : fromEnv ? 'server' : '',
      preview: !value ? '' : secret ? (value.length > 8 ? `…${value.slice(-4)}` : 'saved') : value,
    };
  });
}
