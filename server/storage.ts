import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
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

export type StateName = keyof Files;

export interface StateRemote {
  read(name: StateName): Promise<{ updatedAt: string; data: unknown } | null>;
  write(name: StateName, updatedAt: string, data: unknown): Promise<void>;
}

export class Storage {
  private cache: Partial<Files> = {};
  private writing = new Map<keyof Files, Promise<void>>();
  private meta: Partial<Record<StateName, string>> = {};
  private metaLoaded = false;
  private pulledAt = 0;
  private pulling: Promise<void> | null = null;
  private failed = new Set<StateName>();
  private deleted = new Set<string>();

  /** `cloud`: the shared copy is the only lasting one, so it is never replaced by an empty local file. */
  constructor(private dir: string, private remote?: StateRemote, private cloud = false) {}

  private file(name: keyof Files) {
    return join(this.dir, `${name}.json`);
  }

  private metaFile() {
    return join(this.dir, 'cloud-meta.json');
  }

  private async loadMeta() {
    if (this.metaLoaded) return;
    this.metaLoaded = true;
    try {
      this.meta = JSON.parse(await readFile(this.metaFile(), 'utf8')) as Partial<Record<StateName, string>>;
    } catch {
      this.meta = {};
    }
  }

  private async saveMeta() {
    await mkdir(this.dir, { recursive: true });
    await writeFile(this.metaFile(), JSON.stringify(this.meta), 'utf8');
  }

  private async fileExists(name: StateName) {
    try {
      await stat(this.file(name));
      return true;
    } catch {
      return false;
    }
  }

  /** Pulls a newer shared copy when the live site or another server saved one. */
  private async pullRemote() {
    if (!this.remote) return;
    if (Date.now() - this.pulledAt < 2000) return;
    if (this.pulling) return this.pulling;
    this.pulling = (async () => {
      await this.loadMeta();
      const names: StateName[] = ['training', 'conversations', 'activity'];
      await Promise.all(names.map(async (name) => {
        try {
          const remote = await this.remote!.read(name);
          this.failed.delete(name);
          if (!remote?.updatedAt) return;
          const localAt = this.meta[name] || '';
          const exists = this.cache[name] !== undefined || (await this.fileExists(name));
          if (exists && (!localAt || remote.updatedAt <= localAt)) return;
          if (name === 'training') this.cache.training = remote.data as TrainingFile;
          else if (name === 'conversations') this.cache.conversations = remote.data as Record<string, Conversation>;
          else this.cache.activity = remote.data as ActivityEntry[];
          await mkdir(this.dir, { recursive: true });
          await writeFile(this.file(name), JSON.stringify(remote.data), 'utf8');
          this.meta[name] = remote.updatedAt;
        } catch {
          // The office copy stays in use when the shared file cannot be read.
          this.failed.add(name);
        }
      }));
      await this.saveMeta().catch(() => undefined);
      this.pulledAt = Date.now();
    })().finally(() => {
      this.pulling = null;
    });
    return this.pulling;
  }

  /** Reads the latest shared copy now. Throws when it cannot be read. */
  async refresh(): Promise<void> {
    if (!this.remote) return;
    if (this.pulling) await this.pulling;
    this.pulledAt = 0;
    await this.pullRemote();
    if (this.failed.size) throw new Error('The shared dashboard data could not be read.');
  }

  /** Waits for queued saves, so a short-lived server does not stop halfway through one. */
  async flush(): Promise<void> {
    await Promise.all([...this.writing.values()]);
  }

  /** Uploads the current office files once, so the live dashboard can show the same chats. */
  async publishAll(): Promise<void> {
    if (!this.remote) return;
    await this.loadMeta();
    const names: StateName[] = ['training', 'conversations', 'activity'];
    for (const name of names) {
      const data = await this.load(name);
      // Without a successful read, uploading could replace newer chats saved by the live site.
      if (this.failed.has(name)) continue;
      const updatedAt = new Date().toISOString();
      this.meta[name] = updatedAt;
      await this.remote.write(name, updatedAt, data).catch(() => undefined);
    }
    await this.saveMeta().catch(() => undefined);
  }

  private async load<K extends keyof Files>(name: K): Promise<Files[K]> {
    await this.pullRemote();
    if (this.cache[name] !== undefined) return this.cache[name] as Files[K];
    if (this.cloud && this.failed.has(name)) {
      this.pulledAt = 0;
      throw new Error('The shared dashboard data could not be read. Please try again.');
    }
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
    const saved = next.then(async () => {
      if (!this.remote) return;
      if (this.cloud) await this.mergeRemote(name);
      const updatedAt = new Date().toISOString();
      this.meta[name] = updatedAt;
      await this.saveMeta().catch(() => undefined);
      const upload = this.remote.write(name, updatedAt, this.cache[name]);
      await (this.cloud ? upload : upload.catch(() => undefined));
    });
    this.writing.set(name, saved.catch(() => undefined));
    return saved;
  }

  /** Keeps chats and log entries that another copy of the live server saved in the meantime. */
  private async mergeRemote(name: StateName): Promise<void> {
    if (!this.remote || name === 'training') return;
    const remote = await this.remote.read(name);
    if (!remote?.updatedAt || remote.updatedAt <= (this.meta[name] || '')) return;
    if (name === 'conversations') {
      const mine = (this.cache.conversations ??= {});
      for (const [id, theirs] of Object.entries(remote.data as Record<string, Conversation>)) {
        if (this.deleted.has(id)) continue;
        const own = mine[id];
        if (!own || theirs.lastAt > own.lastAt) mine[id] = theirs;
      }
    } else {
      const mine = (this.cache.activity ??= []);
      const have = new Set(mine.map((e) => e.id));
      const extra = (remote.data as ActivityEntry[]).filter((e) => !have.has(e.id));
      if (extra.length) {
        const merged = [...mine, ...extra].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MAX_ACTIVITY);
        mine.splice(0, mine.length, ...merged);
      }
    }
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
    this.deleted.delete(conv.id);
    all[conv.id] = conv;
    await this.save('conversations');
  }

  async deleteConversation(id: string): Promise<void> {
    const all = await this.load('conversations');
    this.deleted.add(id);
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
