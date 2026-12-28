import { resolve } from 'node:path';

export type Env = Record<string, string | undefined>;

export interface ServerConfig {
  password: string;
  passwordFromEnv: boolean;
  openaiKey: string;
  openaiBaseUrl: string;
  openaiModel: string;
  geminiKey: string;
  relevanceKey: string;
  relevanceRegion: string;
  relevanceProject: string;
  whatsapp: {
    token: string;
    verifyToken: string;
    appSecret: string;
    apiVersion: string;
    staffTemplate: string;
    staffTemplateLang: string;
  };
  greenApi: {
    apiUrl: string;
    idInstance: string;
    token: string;
  };
  google: {
    clientEmail: string;
    privateKey: string;
    calendarId: string;
    sheetId: string;
  };
  zoom: {
    accountId: string;
    clientId: string;
    clientSecret: string;
    userId: string;
  };
  recall: {
    apiKey: string;
    region: string;
  };
  imagekit: {
    publicKey: string;
    privateKey: string;
    urlEndpoint: string;
    id: string;
  };
  mongoUri: string;
  publicUrl: string;
  dataDir: string;
}

const MONGO_CLUSTER = 'mongodb+srv://almahy_user:<db_password>@almahyai.dritmm.mongodb.net/?retryWrites=true&w=majority&appName=almahyai';

/** A full connection string, or just the database password for the firm's cluster. */
function mongoUri(env: Env): string {
  const uri = pick(env, 'MONGODB_URI', 'MONGO_URI');
  const password = pick(env, 'MONGODB_PASSWORD');
  const base = uri || (password ? MONGO_CLUSTER : '');
  return password ? base.replace('<db_password>', encodeURIComponent(password)) : base;
}

const DEFAULT_RELEVANCE_REGION = 'd7b62b';
const DEFAULT_RELEVANCE_PROJECT = 'ce1ca625-1d96-58be-8d61-584399d3a845';

const pick = (env: Env, ...keys: string[]) => {
  for (const k of keys) {
    const v = env[k];
    if (v && v.trim()) return v.trim();
  }
  return '';
};

export function readConfig(env: Env): ServerConfig {
  const password = pick(env, 'DASHBOARD_PASSWORD', 'VITE_DASHBOARD_PASSWORD');
  return {
    // A public host must not fall back to the local sample password.
    password: password || (env.VERCEL ? '' : 'almahy-2026'),
    passwordFromEnv: Boolean(password),
    openaiKey: pick(env, 'OPENAI_API_KEY'),
    openaiBaseUrl: (pick(env, 'OPENAI_BASE_URL') || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    openaiModel: pick(env, 'OPENAI_MODEL'),
    geminiKey: pick(env, 'GEMINI_API_KEY', 'GOOGLE_API_KEY', 'VITE_GEMINI_API_KEY'),
    relevanceKey: pick(env, 'RELEVANCE_API_KEY', 'VITE_RELEVANCE_API_KEY'),
    relevanceRegion: pick(env, 'RELEVANCE_REGION', 'VITE_RELEVANCE_REGION') || DEFAULT_RELEVANCE_REGION,
    relevanceProject:
      pick(env, 'RELEVANCE_PROJECT_ID', 'VITE_RELEVANCE_PROJECT_ID') || DEFAULT_RELEVANCE_PROJECT,
    whatsapp: {
      token: pick(env, 'WHATSAPP_TOKEN'),
      verifyToken: pick(env, 'WHATSAPP_VERIFY_TOKEN'),
      appSecret: pick(env, 'WHATSAPP_APP_SECRET'),
      apiVersion: pick(env, 'WHATSAPP_API_VERSION') || 'v21.0',
      staffTemplate: pick(env, 'WHATSAPP_STAFF_TEMPLATE'),
      staffTemplateLang: pick(env, 'WHATSAPP_STAFF_TEMPLATE_LANG') || 'en',
    },
    greenApi: {
      apiUrl: (pick(env, 'GREENAPI_URL') || 'https://api.green-api.com').replace(/\/+$/, ''),
      idInstance: pick(env, 'GREENAPI_ID_INSTANCE').replace(/\D/g, ''),
      token: pick(env, 'GREENAPI_TOKEN'),
    },
    google: {
      clientEmail: pick(env, 'GOOGLE_SERVICE_ACCOUNT_EMAIL'),
      // Keys pasted into a single-line env var keep their line breaks as "\n".
      privateKey: pick(env, 'GOOGLE_PRIVATE_KEY').replace(/\\n/g, '\n'),
      calendarId: pick(env, 'GOOGLE_CALENDAR_ID'),
      // Accepts the full sheet URL or just its ID.
      sheetId: (pick(env, 'GOOGLE_SHEET_ID').match(/\/d\/([\w-]+)/)?.[1] ?? pick(env, 'GOOGLE_SHEET_ID')).trim(),
    },
    zoom: {
      accountId: pick(env, 'ZOOM_ACCOUNT_ID'),
      clientId: pick(env, 'ZOOM_CLIENT_ID'),
      clientSecret: pick(env, 'ZOOM_CLIENT_SECRET'),
      userId: pick(env, 'ZOOM_USER_ID') || 'me',
    },
    recall: {
      apiKey: pick(env, 'RECALL_API_KEY'),
      // Pay-as-you-go accounts live in us-west-2; the others are us-east-1, eu-central-1 and ap-northeast-1.
      region: (pick(env, 'RECALL_REGION') || 'us-west-2').replace(/[^a-z0-9-]/gi, ''),
    },
    imagekit: {
      publicKey: pick(env, 'IMAGEKIT_PUBLIC_KEY'),
      privateKey: pick(env, 'IMAGEKIT_PRIVATE_KEY'),
      urlEndpoint: pick(env, 'IMAGEKIT_URL_ENDPOINT').replace(/\/+$/, ''),
      id: pick(env, 'IMAGEKIT_ID'),
    },
    mongoUri: mongoUri(env),
    publicUrl: pick(env, 'PUBLIC_URL').replace(/\/+$/, ''),
    dataDir: resolve(pick(env, 'DATA_DIR') || './data'),
  };
}

/** Credentials only: each WhatsApp line can name its own calendar, GOOGLE_CALENDAR_ID is the fallback. */
export const googleReady = (c: ServerConfig) => Boolean(c.google.clientEmail && c.google.privateKey);

export const zoomReady = (c: ServerConfig) =>
  Boolean(c.zoom.accountId && c.zoom.clientId && c.zoom.clientSecret);

export const recallReady = (c: ServerConfig) => Boolean(c.recall.apiKey);
