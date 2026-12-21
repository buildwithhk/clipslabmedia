import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createLocalApiMiddleware } from './scripts/local-api-middleware.mjs';

function clipslabLocalApiPlugin() {
  return {
    name: 'clipslab-local-api',
    configureServer(server) {
      server.middlewares.use(createLocalApiMiddleware(process.cwd()));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createLocalApiMiddleware(process.cwd()));
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), clipslabLocalApiPlugin()],
  server: {
    port: 5173,
    host: true,
    open: true,
  },
});
