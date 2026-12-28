import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readConfig } from './config';
import { createApiHandler } from './api';
import { sendText } from './http';

/**
 * Production server: serves the built dashboard (dist/) and runs the WhatsApp autopilot.
 * Start with `npm run build && npm start`, or use the Dockerfile.
 */

try {
  process.loadEnvFile?.('.env');
} catch {
  /* no .env file: variables come from the host */
}

const cfg = readConfig(process.env);
if (!cfg.passwordFromEnv) {
  console.error('DASHBOARD_PASSWORD is not set. Refusing to start a public server with the default password.');
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const staticDir = resolve(process.env.STATIC_DIR || join(here, '..', 'dist'));
const port = Number(process.env.PORT) || 3000;
const api = createApiHandler(() => process.env);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

async function serveStatic(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method not allowed.');
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://local').pathname);
  } catch {
    return sendText(res, 400, 'Bad request.');
  }
  const target = normalize(join(staticDir, pathname));
  if (target !== staticDir && !target.startsWith(staticDir + sep)) return sendText(res, 403, 'Forbidden.');

  let file = target;
  let info = await stat(file).catch(() => null);
  if (!info || info.isDirectory()) {
    // Single-page app: unknown paths get index.html.
    file = join(staticDir, 'index.html');
    info = await stat(file).catch(() => null);
    if (!info) return sendText(res, 404, 'Dashboard not built. Run npm run build.');
  }
  const ext = extname(file).toLowerCase();
  res.statusCode = 200;
  res.setHeader('Content-Type', TYPES[ext] ?? 'application/octet-stream');
  res.setHeader('Content-Length', info.size);
  res.setHeader(
    'Cache-Control',
    file.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache'
  );
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.url === '/healthz') return sendText(res, 200, 'ok');
  api(req, res, () => {
    serveStatic(req, res).catch(() => {
      if (!res.headersSent) sendText(res, 500, 'Server error.');
    });
  });
});

server.on('upgrade', (req, socket, head) => {
  if (!api.live.upgrade(req, socket, head)) socket.destroy();
});

server.listen(port, () => {
  console.log(`Almahy AI dashboard and WhatsApp autopilot running on port ${port}`);
  console.log(`Data folder: ${cfg.dataDir}`);
  if (cfg.publicUrl) console.log(`WhatsApp webhook URL: ${cfg.publicUrl}/webhook/whatsapp`);
});

const stop = () => {
  api.live.close();
  server.close(() => process.exit(0));
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
