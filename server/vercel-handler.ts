import { createServer } from 'node:http';
import { createApiHandler } from './api';

if (!process.env.DATA_DIR) process.env.DATA_DIR = '/tmp/almahy-data';

const api = createApiHandler(() => process.env as Record<string, string | undefined>);

/** Bundled Vercel entry. The original request path is kept by the rewrite in vercel.json. */
const server = createServer((req, res) => {
  api(req, res, () => {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Not found.' }));
  });
});

server.on('upgrade', (req, socket, head) => {
  if (!api.live.upgrade(req, socket, head)) socket.destroy();
});

export default server;
