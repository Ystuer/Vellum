// Dev entry: the API server on its own, next to the Vite dev server (`npm run dev`).
// The desktop app starts the same app from electron/main.ts instead.

import * as path from 'node:path';
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { getVaultsRoot, initVaults } from './vaultRegistry.ts';

const PORT = 5175;
const HOST = '127.0.0.1';

await initVaults(
  path.resolve(process.env.VAULTS_DIR ?? 'vaults'),
  path.resolve(process.env.VAULT_DIR ?? 'vault'),
);

serve({ fetch: createApp().fetch, port: PORT, hostname: HOST }, () => {
  console.log(`Vault server on http://${HOST}:${PORT} — vaults at ${getVaultsRoot()}`);
});
