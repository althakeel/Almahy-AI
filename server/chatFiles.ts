import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ConvMedia } from '../src/autopilot/types';
import type { ServerConfig } from './config';
import { downloadImageKit, imageKitReady, uploadImageKit } from './imagekit';

/** WhatsApp accepts these from the office chat. Larger files are refused before they are sent. */
export const MAX_CHAT_FILE = 20 * 1024 * 1024;

const KINDS: Record<string, ConvMedia['kind']> = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/gif': 'image',
  'video/mp4': 'video',
  'video/3gpp': 'video',
  'video/quicktime': 'video',
  'application/pdf': 'pdf',
};

export function chatFileKind(mime: string, name = ''): ConvMedia['kind'] | null {
  const clean = mime.split(';')[0].trim().toLowerCase();
  if (KINDS[clean]) return KINDS[clean];
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'image';
  if (['mp4', '3gp', 'mov'].includes(ext)) return 'video';
  if (ext === 'pdf') return 'pdf';
  return null;
}

export function safeFileName(name: string): string {
  const base = name.replace(/[/\\?%*:|"<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return (base || 'file').slice(0, 80);
}

const idOk = (id: string) => /^f-[a-z0-9]+$/.test(id);

export async function saveChatFile(
  dir: string,
  bytes: Buffer,
  mime: string,
  name: string,
  cfg?: ServerConfig
): Promise<ConvMedia> {
  if (!bytes.length) throw new Error('That file is empty.');
  if (bytes.length > MAX_CHAT_FILE) throw new Error('That file is larger than 20 MB.');
  const kind = chatFileKind(mime, name);
  if (!kind) throw new Error('Send a photo, a video (MP4) or a PDF.');
  const id = `f-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const folder = join(dir, 'chat-files');
  await mkdir(folder, { recursive: true });
  const media: ConvMedia = {
    id,
    kind,
    name: safeFileName(name),
    mime: mime.split(';')[0].trim().toLowerCase() || (kind === 'pdf' ? 'application/pdf' : 'application/octet-stream'),
    size: bytes.length,
  };
  await writeFile(join(folder, `${id}.bin`), bytes);
  if (cfg && imageKitReady(cfg)) {
    const uploaded = await uploadImageKit(cfg, bytes, media.mime, media.name);
    media.imagekitFileId = uploaded.fileId;
    media.imagekitPath = uploaded.filePath;
  }
  await writeFile(join(folder, `${id}.json`), JSON.stringify(media));
  return media;
}

export async function readChatFile(
  dir: string,
  id: string,
  cfg?: ServerConfig,
  remote?: ConvMedia
): Promise<{ media: ConvMedia; bytes: Buffer } | null> {
  if (!idOk(id)) return null;
  try {
    const media = JSON.parse(await readFile(join(dir, 'chat-files', `${id}.json`), 'utf8')) as ConvMedia;
    const bytes = await readFile(join(dir, 'chat-files', `${id}.bin`));
    return { media, bytes };
  } catch {
    const media = remote?.id === id ? remote : null;
    if (!media?.imagekitPath || !cfg || !imageKitReady(cfg)) return null;
    try {
      const bytes = await downloadImageKit(cfg, media.imagekitPath);
      return { media, bytes };
    } catch {
      return null;
    }
  }
}
