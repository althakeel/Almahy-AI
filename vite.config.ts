import { defineConfig, loadEnv } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createApiHandler } from './server/api';

/**
 * Runs the same API and WhatsApp autopilot as the production server (server/index.ts) inside `npm run dev`.
 * `.env.local` is re-read on every request, so new keys work without a restart.
 */
function apiPlugin(mode: string): Plugin {
  // Created only when a server starts: the handler starts the WhatsApp listener and timers, which would keep
  // `vite build` from exiting and make it compete with the running dashboard for incoming messages.
  const handler = () => createApiHandler(() => ({ ...process.env, ...loadEnv(mode, process.cwd(), '') }));
  return {
    name: 'almahy-api',
    configureServer(server) {
      const api = handler();
      server.middlewares.use(api);
      // Vite keeps its own upgrade listener for hot reload, so other paths are left alone.
      server.httpServer?.on('upgrade', (req, socket, head) => void api.live.upgrade(req, socket, head));
      server.httpServer?.on('close', api.live.close);
    },
    configurePreviewServer(server) {
      const api = handler();
      server.middlewares.use(api);
      server.httpServer.on('upgrade', (req, socket, head) => void api.live.upgrade(req, socket, head));
      server.httpServer.on('close', api.live.close);
    },
  };
}

export default defineConfig(({ mode }) => {
  return {
    plugins: [react(), tailwindcss(), apiPlugin(mode)],
    server: {
      port: 3000,
      strictPort: true,
      host: true,
    },
    preview: {
      port: 3000,
      strictPort: true,
    },
  };
});
