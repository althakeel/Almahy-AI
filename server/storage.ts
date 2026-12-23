import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ActivityEntry, Conversation, TrainingFile } from '../src/autopilot/types';
import type { TrainingData } from '../src/training/store';

/**
 * Small JSON-file database for the autopilot server.
 * Files live in DATA_DIR (default ./data). Mount that folder as a persistent volume in the cloud.
 */

interface Files {
  training: TrainingFile;
  conversations: Record<string, Conversation>;
  activity: ActivityEntry[];
}

const DEFAULTS: Files = {
  training: { version: 0, updatedAt: '', data: null },
  conversations: {},
  activity: [],
};

const MAX_ACTIVITY = 500;
const MAX_MESSAGES = 300;

export class Storage {
  private cache: Partial<Files> = {};
  private writing = new Map<keyof Files, Promise<void>>();

  constructor(private dir: string) {}

  private file(name: keyof Files) {
    return join(this.dir, `${name}.json`);
  }

  private async load<K extends keyof Files>(name: K): Promise<Files[K]> {
    if (this.cache[name] !== undefined) return this.cache[name] as Files[K];
    try {
      const raw = await readFile(this.file(name), 'utf8');
      this.cache[name] = JSON.parse(raw) as Files[K];
    } catch {
      this.cache[name] = structuredClone(DEFAULTS[name]);
    }
    return this.cache[name] as Files[K];
  }

  /** Writes are queued per file and done via a temp file + rename, so a crash never leaves half a file. */
  private save<K extends keyof Files>(name: K): Promise<void> {
    const prev = this.writing.get(name) ?? Promise.resolve();
    const next = prev.then(async () => {
      await mkdir(this.dir, { recursive: true });
      const target = this.file(name);
      const tmp = `${target}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;
      await writeFile(tmp, JSON.stringify(this.cache[name]), 'utf8');
      await rename(tmp, target);
    });
    this.writing.set(name, next.catch(() => undefined));
    return next;
  }

  /* Training */

  async getTraining(): Promise<TrainingFile> {
    return this.load('training');
  }

  async setTraining(data: TrainingData): Promise<TrainingFile> {
    const cur = await this.load('training');
    const next: TrainingFile = {
      version: cur.version + 1,
      updatedAt: new Date().toISOString(),
      data,
    };
    this.cache.training = next;
    await this.save('training');
    return next;
  }

  /* Conversations */

  async listConversations(): Promise<Conversation[]> {
    const all = await this.load('conversations');
    return Object.values(all).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    const all = await this.load('conversations');
    return all[id];
  }

  async putConversation(conv: Conversation): Promise<void> {
    const all = await this.load('conversations');
    if (conv.messages.length > MAX_MESSAGES) conv.messages = conv.messages.slice(-MAX_MESSAGES);
    if (conv.seenIds.length > 50) conv.seenIds = conv.seenIds.slice(-50);
    all[conv.id] = conv;
    await this.save('conversations');
  }

  async deleteConversation(id: string): Promise<void> {
    const all = await this.load('conversations');
    delete all[id];
    await this.save('conversations');
  }

  /* Activity log */

  async log(entry: Omit<ActivityEntry, 'id' | 'at'>): Promise<void> {
    const list = await this.load('activity');
    list.unshift({
      ...entry,
      id: `act-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
    });
    if (list.length > MAX_ACTIVITY) list.length = MAX_ACTIVITY;
    await this.save('activity');
  }

  async activity(limit = 100): Promise<ActivityEntry[]> {
    const list = await this.load('activity');
    return list.slice(0, limit);
  }
}
