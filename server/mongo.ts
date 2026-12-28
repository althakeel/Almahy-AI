import { MongoClient } from 'mongodb';
import type { Collection, Db } from 'mongodb';
import type { ServerConfig } from './config';

/** The dashboard's data and meeting transcripts are kept in MongoDB. */

export interface StoredTranscript {
  _id: string;
  convId: string;
  clientName: string;
  clientPhone: string;
  start: string;
  end: string;
  title?: string;
  agenda?: string;
  notes: string;
  transcript: string;
  savedAt: Date;
}

const g = globalThis as { __almahyMongo?: { uri: string; client: Promise<MongoClient> } };

export const mongoReady = (cfg: ServerConfig) => Boolean(cfg.mongoUri) && !cfg.mongoUri.includes('<db_password>');

async function database(cfg: ServerConfig): Promise<Db> {
  if (g.__almahyMongo?.uri !== cfg.mongoUri) {
    void g.__almahyMongo?.client.then((c) => c.close()).catch(() => undefined);
    const client = new MongoClient(cfg.mongoUri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5, ignoreUndefined: true }).connect();
    const entry = { uri: cfg.mongoUri, client };
    g.__almahyMongo = entry;
    client.catch(() => {
      if (g.__almahyMongo === entry) g.__almahyMongo = undefined;
    });
  }
  const client = await g.__almahyMongo.client;
  return client.db('almahy');
}

async function transcripts(cfg: ServerConfig): Promise<Collection<StoredTranscript>> {
  return (await database(cfg)).collection<StoredTranscript>('meeting_transcripts');
}

interface StateDoc {
  _id: string;
  updatedAt: string;
  data?: unknown;
}
type ConvDoc = { _id: string } & Record<string, unknown>;

/** Reads chats, training or the activity log. Returns null when MongoDB does not hold it yet. */
export async function readState(cfg: ServerConfig, name: string): Promise<{ updatedAt: string; data: unknown } | null> {
  try {
    const db = await database(cfg);
    const doc = await db.collection<StateDoc>('dashboard_state').findOne({ _id: name });
    if (!doc) return null;
    if (name !== 'conversations') return { updatedAt: doc.updatedAt, data: doc.data };
    const convs = await db.collection<ConvDoc>('conversations').find().toArray();
    return { updatedAt: doc.updatedAt, data: Object.fromEntries(convs.map(({ _id, ...c }) => [_id, c])) };
  } catch (e) {
    throw clean(e);
  }
}

export async function writeState(cfg: ServerConfig, name: string, updatedAt: string, data: unknown): Promise<void> {
  try {
    const db = await database(cfg);
    const state = db.collection<StateDoc>('dashboard_state');
    if (name !== 'conversations') {
      await state.replaceOne({ _id: name }, { updatedAt, data }, { upsert: true });
      return;
    }
    const convs = db.collection<ConvDoc>('conversations');
    const entries = Object.entries(data as Record<string, Record<string, unknown>>);
    if (entries.length) {
      await convs.bulkWrite(
        entries.map(([id, c]) => ({ replaceOne: { filter: { _id: id }, replacement: { ...c }, upsert: true } })),
        { ordered: false }
      );
    }
    await convs.deleteMany({ _id: { $nin: entries.map(([id]) => id) } });
    await state.replaceOne({ _id: name }, { updatedAt }, { upsert: true });
  } catch (e) {
    throw clean(e);
  }
}

/** Copies older data in only when MongoDB has none, so a newer copy is never replaced. */
export async function seedState(cfg: ServerConfig, name: string, updatedAt: string, data: unknown): Promise<void> {
  const db = await database(cfg);
  if (await db.collection<StateDoc>('dashboard_state').findOne({ _id: name })) return;
  await writeState(cfg, name, updatedAt, data);
}

interface SealedDoc {
  _id: string;
  sealed: string;
  savedAt: Date;
}

export async function readSealed(cfg: ServerConfig, name: string): Promise<string | null> {
  try {
    const doc = await (await database(cfg)).collection<SealedDoc>('confidential').findOne({ _id: name });
    return doc?.sealed ?? null;
  } catch (e) {
    throw clean(e);
  }
}

export async function writeSealed(cfg: ServerConfig, name: string, sealed: string, onlyIfMissing = false): Promise<void> {
  try {
    const col = (await database(cfg)).collection<SealedDoc>('confidential');
    if (onlyIfMissing) await col.updateOne({ _id: name }, { $setOnInsert: { sealed, savedAt: new Date() } }, { upsert: true });
    else await col.replaceOne({ _id: name }, { sealed, savedAt: new Date() }, { upsert: true });
  } catch (e) {
    throw clean(e);
  }
}

/** Hides the connection string from error messages. */
function clean(e: unknown): Error {
  const msg = String((e as Error)?.message ?? e).replace(/mongodb(\+srv)?:\/\/\S+/g, 'MongoDB');
  if (/auth/i.test(msg)) return new Error('MongoDB refused the password.');
  if (/timed out|ENOTFOUND|ECONNREFUSED|whitelist|not allowed/i.test(msg)) {
    return new Error('MongoDB could not be reached. In MongoDB Atlas, allow access from anywhere (0.0.0.0/0) under Network Access.');
  }
  return new Error(`MongoDB: ${msg.slice(0, 200)}`);
}

export async function saveTranscript(cfg: ServerConfig, doc: Omit<StoredTranscript, 'savedAt'>): Promise<void> {
  try {
    const col = await transcripts(cfg);
    await col.replaceOne({ _id: doc._id }, { ...doc, savedAt: new Date() }, { upsert: true });
  } catch (e) {
    throw clean(e);
  }
}

export async function loadTranscript(cfg: ServerConfig, id: string): Promise<StoredTranscript | null> {
  try {
    return await (await transcripts(cfg)).findOne({ _id: id });
  } catch (e) {
    throw clean(e);
  }
}

export async function checkMongo(cfg: ServerConfig): Promise<string> {
  try {
    const n = await (await transcripts(cfg)).countDocuments();
    return `Connected to MongoDB. ${n} meeting transcript${n === 1 ? '' : 's'} saved.`;
  } catch (e) {
    throw clean(e);
  }
}
