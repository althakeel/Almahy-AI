import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiHandler } from '../server/api';

if (!process.env.DATA_DIR) process.env.DATA_DIR = '/tmp/almahy-data';

const api = createApiHandler(() => process.env as Record<string, string | undefined>);

/** Vercel entry for the dashboard API, including the sign-in check. */
export default function handler(req: IncomingMessage, res: ServerResponse) {
  const url = req.url ?? '/';
  if (url.startsWith('/api/webhook/')) req.url = url.replace('/api/webhook/', '/webhook/');
  return api(req, res, () => {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Not found.' }));
  });
}
