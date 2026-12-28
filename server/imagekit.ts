import { createHmac } from 'node:crypto';
import type { ServerConfig } from './config';

export const imageKitReady = (c: ServerConfig) => Boolean(c.imagekit.privateKey && c.imagekit.urlEndpoint);

const authHeader = (privateKey: string) => `Basic ${Buffer.from(`${privateKey}:`).toString('base64')}`;

const endpointOf = (url: string) => url.replace(/\/+$/, '');

/** Checks the private key without uploading a client file. */
export async function checkImageKit(cfg: ServerConfig): Promise<string> {
  const r = await fetch('https://api.imagekit.io/v1/files?limit=1', {
    headers: { Authorization: authHeader(cfg.imagekit.privateKey) },
    signal: AbortSignal.timeout(20_000),
  });
  if (r.status === 401 || r.status === 403) throw new Error('ImageKit rejected the private key.');
  if (!r.ok) throw new Error(`ImageKit check failed (${r.status}).`);
  return 'ImageKit is connected. WhatsApp photos, videos and PDFs are saved there as private files.';
}

export async function uploadImageKit(
  cfg: ServerConfig,
  bytes: Buffer,
  mime: string,
  name: string
): Promise<{ fileId: string; filePath: string }> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(bytes)], { type: mime || 'application/octet-stream' }), name);
  form.append('fileName', name);
  form.append('useUniqueFileName', 'true');
  form.append('folder', '/almahy/chat-files');
  form.append('isPrivateFile', 'true');
  const r = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
    method: 'POST',
    headers: { Authorization: authHeader(cfg.imagekit.privateKey) },
    body: form,
    signal: AbortSignal.timeout(60_000),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`ImageKit upload failed: ${text.slice(0, 160) || r.status}`);
  const body = JSON.parse(text) as { fileId?: string; filePath?: string };
  if (!body.fileId || !body.filePath) throw new Error('ImageKit upload did not return a file id.');
  return { fileId: body.fileId, filePath: body.filePath };
}

function signedUrl(cfg: ServerConfig, filePath: string, expireSeconds = 300, query = ''): string {
  const endpoint = `${endpointOf(cfg.imagekit.urlEndpoint)}/`;
  const path = filePath.replace(/^\/+/, '') + (query ? `?${query}` : '');
  const expiry = Math.floor(Date.now() / 1000) + expireSeconds;
  const signature = createHmac('sha1', cfg.imagekit.privateKey).update(`${path}${expiry}`).digest('hex');
  return `${endpoint}${path}${query ? '&' : '?'}ik-t=${expiry}&ik-s=${signature}`;
}

export async function downloadImageKit(cfg: ServerConfig, filePath: string): Promise<Buffer> {
  const r = await fetch(signedUrl(cfg, filePath), { signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`ImageKit could not open that file (${r.status}).`);
  return Buffer.from(await r.arrayBuffer());
}

const STATE_FOLDER = '/almahy/state';

/** Replaces one private dashboard file so the office computer and the live site can share chats. */
export async function uploadStateFile(cfg: ServerConfig, name: string, body: string): Promise<void> {
  const form = new FormData();
  form.append('file', new Blob([body], { type: 'application/json' }), name);
  form.append('fileName', name);
  form.append('useUniqueFileName', 'false');
  form.append('overwriteFile', 'true');
  form.append('folder', STATE_FOLDER);
  form.append('isPrivateFile', 'true');
  const r = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
    method: 'POST',
    headers: { Authorization: authHeader(cfg.imagekit.privateKey) },
    body: form,
    signal: AbortSignal.timeout(60_000),
  });
  if (!r.ok) {
    const text = await r.text();
    throw new Error(`ImageKit state upload failed: ${text.slice(0, 160) || r.status}`);
  }
}

/** Reads one private dashboard file. Missing files return null. */
export async function downloadStateFile(cfg: ServerConfig, name: string): Promise<string | null> {
  // A fresh query value keeps the CDN from serving an older copy of a file that was just replaced.
  const fresh = `v=${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const r = await fetch(signedUrl(cfg, `${STATE_FOLDER}/${name}`, 300, fresh), {
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`ImageKit could not open the dashboard file (${r.status}).`);
  return r.text();
}
