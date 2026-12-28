import { MongoClient } from 'mongodb';
import type { Collection } from 'mongodb';
import type { ServerConfig } from './config';

/** Meeting transcripts are kept in MongoDB, one document per Zoom meeting. */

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

async function transcripts(cfg: ServerConfig): Promise<Collection<StoredTranscript>> {
  if (g.__almahyMongo?.uri !== cfg.mongoUri) {
    void g.__almahyMongo?.client.then((c) => c.close()).catch(() => undefined);
    const client = new MongoClient(cfg.mongoUri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 }).connect();
    const entry = { uri: cfg.mongoUri, client };
    g.__almahyMongo = entry;
    client.catch(() => {
      if (g.__almahyMongo === entry) g.__almahyMongo = undefined;
    });
  }
  const client = await g.__almahyMongo.client;
  return client.db('almahy').collection<StoredTranscript>('meeting_transcripts');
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
