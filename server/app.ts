// Thin localhost-only file server for the vault. The API is a small, explicit
// allowlist of operations — no generic path/command endpoints (docs/PROJECT.md §9.1).

import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { streamSSE, type SSEStreamingApi } from 'hono/streaming';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type {
  AiCheckResult,
  AiSettingsInfo,
  AiStreamEvent,
  NoteContent,
  SaveResult,
  VaultInfo,
  VaultsInfo,
} from '../shared/types.ts';
import { checkConnection, createAiClient, streamAnswer, toAiError } from './ai/client.ts';
import { parseApiKey, type AiKeyStore } from './ai/keyStore.ts';
import { buildPrompt, parseAiRunRequest } from './ai/prompt.ts';
import { readAiSettings, writeAiSettings } from './ai/settings.ts';
import { readAttachment, saveAttachment } from './attachments.ts';
import { parseConfig, readConfig, writeConfig } from './config.ts';
import { findBacklinks } from './backlinks.ts';
import { buildGraph } from './graph.ts';
import { searchVault } from './search.ts';
import { collectTags } from './tags.ts';
import {
  createFolder,
  createNote,
  deleteFolder,
  deleteNote,
  listTree,
  readNote,
  renameNote,
  VaultError,
  writeNote,
} from './vault.ts';
import {
  activeVaultDir,
  createVault,
  getActiveVault,
  getVaultsRoot,
  listVaults,
  setActiveVault,
} from './vaultRegistry.ts';

// Two layers against cross-site requests from malicious webpages:
// 1. Origin allowlist — browsers attach Origin to cross-origin requests; only
//    localhost origins pass (any port, because Vite falls back when its
//    default port is taken).
// 2. A custom header the app always sends. A foreign page cannot attach it
//    without a CORS preflight, and this server never answers preflights.
const localOrigin = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;
const APP_HEADER = 'x-vault-app';

// Request bodies are untrusted input; pull fields out with type checks.
function requireString(body: Record<string, unknown>, field: string): string {
  const value = body[field];
  if (typeof value !== 'string') {
    throw new VaultError(400, `Request body needs a string "${field}" field.`);
  }
  return value;
}

function optionalNumber(body: Record<string, unknown>, field: string): number | undefined {
  const value = body[field];
  if (value === undefined) return undefined;
  if (typeof value !== 'number') {
    throw new VaultError(400, `Request body field "${field}" must be a number.`);
  }
  return value;
}

function optionalString(body: Record<string, unknown>, field: string): string | undefined {
  const value = body[field];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new VaultError(400, `Request body field "${field}" must be a string.`);
  }
  return value;
}

function requireBoolean(body: Record<string, unknown>, field: string): boolean {
  const value = body[field];
  if (typeof value !== 'boolean') {
    throw new VaultError(400, `Request body needs a true/false "${field}" field.`);
  }
  return value;
}

const sendAiEvent = (stream: SSEStreamingApi, event: AiStreamEvent) =>
  stream.writeSSE({ event: event.type, data: JSON.stringify(event) });

// Once an answer is streaming the HTTP status is already sent, so failures
// travel as an 'error' event instead; non-SDK errors are bugs, logged here.
function streamErrorMessage(err: unknown): string {
  try {
    return toAiError(err).message;
  } catch {
    console.error(err);
    return 'Unexpected server error while answering. See the server log.';
  }
}

async function jsonBody(c: { req: { json: () => Promise<unknown> } }): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new VaultError(400, 'Request body must be JSON.');
  }
  if (typeof body !== 'object' || body === null) {
    throw new VaultError(400, 'Request body must be a JSON object.');
  }
  return body as Record<string, unknown>;
}

export interface AppOptions {
  /** Absolute path of the built UI (`dist/`). Omitted in dev, where Vite serves the UI. */
  staticDir?: string;
  /** Where a pasted API key is kept (desktop app). Omitted in dev: see AiSettingsInfo.keyStorage. */
  aiKeyStore?: AiKeyStore;
}

/** The API app (plus the built UI when `staticDir` is set). Call `initVaults()` first. */
export function createApp(options: AppOptions = {}): Hono {
  const app = new Hono();

  app.use('/api/*', async (c, next) => {
    const origin = c.req.header('origin');
    if (origin !== undefined && !localOrigin.test(origin)) {
      return c.json({ error: 'Origin not allowed.' }, 403);
    }
    // <img> tags can't send custom headers, so attachment GETs rely on the
    // origin check alone. Cross-origin pages can embed an image but never read
    // its bytes, and every mutating route still requires the header.
    const isAttachmentGet = c.req.method === 'GET' && c.req.path.startsWith('/api/attachment/');
    if (!isAttachmentGet && c.req.header(APP_HEADER) !== '1') {
      return c.json(
        { error: 'Missing X-Vault-App header. The vault app sends it automatically.' },
        403,
      );
    }
    await next();
  });

  app.onError((err, c) => {
    if (err instanceof VaultError) {
      return c.json({ error: err.message }, err.status as ContentfulStatusCode);
    }
    console.error(err);
    return c.json({ error: 'Unexpected server error. See the server log.' }, 500);
  });

  // Every route below operates on the active vault, resolved per request so a
  // switch (PUT /api/vaults/active) takes effect without a restart.

  app.get('/api/vault', async (c) => {
    const info: VaultInfo = { name: getActiveVault(), tree: await listTree(activeVaultDir()) };
    return c.json(info);
  });

  app.get('/api/vaults', async (c) => {
    const info: VaultsInfo = { vaults: await listVaults(getVaultsRoot()), active: getActiveVault() };
    return c.json(info);
  });

  app.post('/api/vaults', async (c) => {
    const body = await jsonBody(c);
    await createVault(getVaultsRoot(), requireString(body, 'name'));
    return c.json({ ok: true }, 201);
  });

  app.put('/api/vaults/active', async (c) => {
    const body = await jsonBody(c);
    await setActiveVault(requireString(body, 'name'));
    return c.json({ ok: true });
  });

  app.get('/api/note', async (c) => {
    const relPath = c.req.query('path') ?? '';
    const note: NoteContent = await readNote(activeVaultDir(), relPath);
    return c.json(note);
  });

  app.post('/api/note', async (c) => {
    const body = await jsonBody(c);
    const relPath = requireString(body, 'path');
    await createNote(activeVaultDir(), relPath, optionalString(body, 'content') ?? '');
    return c.json({ ok: true }, 201);
  });

  app.put('/api/note', async (c) => {
    const body = await jsonBody(c);
    const relPath = requireString(body, 'path');
    const content = requireString(body, 'content');
    const baseMtimeMs = optionalNumber(body, 'baseMtimeMs');
    const result: SaveResult = await writeNote(activeVaultDir(), relPath, content, baseMtimeMs);
    return c.json(result);
  });

  app.post('/api/folder', async (c) => {
    const body = await jsonBody(c);
    await createFolder(activeVaultDir(), requireString(body, 'path'));
    return c.json({ ok: true }, 201);
  });

  app.delete('/api/folder', async (c) => {
    await deleteFolder(activeVaultDir(), c.req.query('path') ?? '');
    return c.json({ ok: true });
  });

  app.post('/api/rename', async (c) => {
    const body = await jsonBody(c);
    const result = await renameNote(
      activeVaultDir(),
      requireString(body, 'path'),
      requireString(body, 'newPath'),
    );
    return c.json({ ok: true, ...result });
  });

  app.get('/api/config', async (c) => c.json(await readConfig(activeVaultDir())));

  app.put('/api/config', async (c) => {
    const config = parseConfig(await jsonBody(c));
    await writeConfig(activeVaultDir(), config);
    return c.json({ ok: true });
  });

  app.get('/api/tags', async (c) => c.json({ tags: await collectTags(activeVaultDir()) }));

  app.get('/api/search', async (c) => {
    const query = c.req.query('q') ?? '';
    return c.json({ results: await searchVault(activeVaultDir(), query) });
  });

  app.get('/api/graph', async (c) => c.json(await buildGraph(activeVaultDir())));

  app.get('/api/backlinks', async (c) => {
    const relPath = c.req.query('path') ?? '';
    return c.json({ backlinks: await findBacklinks(activeVaultDir(), relPath) });
  });

  app.delete('/api/note', async (c) => {
    const relPath = c.req.query('path') ?? '';
    await deleteNote(activeVaultDir(), relPath);
    return c.json({ ok: true });
  });

  app.post('/api/attachment', async (c) => {
    const body = await jsonBody(c);
    const result = await saveAttachment(
      activeVaultDir(),
      requireString(body, 'name'),
      requireString(body, 'dataBase64'),
    );
    return c.json(result, 201);
  });

  app.get('/api/attachment/:name', async (c) => {
    const { data, contentType } = await readAttachment(activeVaultDir(), c.req.param('name'));
    return c.body(new Uint8Array(data), 200, {
      'content-type': contentType,
      'cache-control': 'no-cache',
    });
  });

  // AI assistant: opt-in. The key never appears in a response, and while the
  // assistant is off no route here contacts Anthropic.

  const aiSettingsInfo = async (): Promise<AiSettingsInfo> => ({
    enabled: (await readAiSettings(getVaultsRoot())).enabled,
    keyStorage: options.aiKeyStore === undefined ? 'environment' : 'app',
    hasSavedKey: (await options.aiKeyStore?.read()) != null,
  });

  const requireKeyStore = (): AiKeyStore => {
    if (options.aiKeyStore === undefined) {
      throw new VaultError(
        400,
        'This server can’t store an API key. In `npm run dev`, set ANTHROPIC_API_KEY or run `ant auth login` instead.',
      );
    }
    return options.aiKeyStore;
  };

  app.get('/api/ai/settings', async (c) => c.json(await aiSettingsInfo()));

  app.put('/api/ai/settings', async (c) => {
    const body = await jsonBody(c);
    await writeAiSettings(getVaultsRoot(), { enabled: requireBoolean(body, 'enabled') });
    return c.json(await aiSettingsInfo());
  });

  app.put('/api/ai/key', async (c) => {
    const body = await jsonBody(c);
    await requireKeyStore().write(parseApiKey(requireString(body, 'key')));
    return c.json(await aiSettingsInfo());
  });

  app.delete('/api/ai/key', async (c) => {
    await requireKeyStore().clear();
    return c.json(await aiSettingsInfo());
  });

  const requireAiEnabled = async () => {
    if (!(await readAiSettings(getVaultsRoot())).enabled) {
      throw new VaultError(403, 'The AI assistant is turned off. Turn it on in Settings first.');
    }
  };

  app.post('/api/ai/check', async (c) => {
    await requireAiEnabled();
    try {
      const client = await createAiClient(options.aiKeyStore);
      const result: AiCheckResult = { model: await checkConnection(client) };
      return c.json(result);
    } catch (err) {
      throw toAiError(err);
    }
  });

  // Validation and setup errors are ordinary JSON error responses; after that
  // the answer streams as server-sent events (AiStreamEvent).
  app.post('/api/ai/run', async (c) => {
    await requireAiEnabled();
    const prompt = buildPrompt(parseAiRunRequest(await jsonBody(c)));
    let client;
    try {
      client = await createAiClient(options.aiKeyStore);
    } catch (err) {
      throw toAiError(err);
    }

    return streamSSE(c, async (stream) => {
      const answer = streamAnswer(client, prompt);
      // The user cancelled or closed the app: stop generating, stop paying.
      stream.onAbort(() => answer.abort());
      try {
        for await (const event of answer) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            await sendAiEvent(stream, { type: 'text', text: event.delta.text });
          }
        }
        const final = await answer.finalMessage();
        if (final.stop_reason === 'refusal') {
          await sendAiEvent(stream, {
            type: 'error',
            message: 'Claude declined to help with this request. Try rewording it.',
          });
          return;
        }
        await sendAiEvent(stream, { type: 'done', truncated: final.stop_reason === 'max_tokens' });
      } catch (err) {
        if (stream.aborted) return;
        await sendAiEvent(stream, { type: 'error', message: streamErrorMessage(err) });
      }
    });
  });

  if (options.staticDir !== undefined) {
    app.use('/*', serveStatic({ root: options.staticDir }));
  }

  return app;
}
