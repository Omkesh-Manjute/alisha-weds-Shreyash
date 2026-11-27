/**
 * Royal E-Invites — Local Full-Stack Dev & Production-Parity Server
 * Mounts Cloud Functions Express app (`functions/index.js`) at `/api/**`
 * alongside static site assets on port 8768 so Cashfree PG APIs run live.
 */
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const express = require(path.join(ROOT, 'functions', 'node_modules', 'express'));
const { _app: apiApp } = require(path.join(ROOT, 'functions', 'index.js'));

const PORT = Number(process.env.PORT || 8768);
const server = express();

process.on('uncaughtException', (err) => {
  console.error('[dev-server] uncaughtException:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[dev-server] unhandledRejection:', reason);
});

// Mount Cashfree PG, /api/invite/render, /api/health, and /api/admin/overview
server.use(apiApp);

// Serve static workspace files (portal, partner, admin, design-1..23, assets)
server.use(express.static(ROOT, { extensions: ['html'] }));

const httpServer = server.listen(PORT, '0.0.0.0', () => {
  console.log(`Royal E-Invites full-stack server running at http://localhost:${PORT}`);
});

httpServer.on('error', (err) => {
  console.error('[dev-server] HTTP server error:', err);
  process.exitCode = 1;
});
