import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { initVaults } from '../vaultRegistry.ts';
import type { AiKeyStore } from './keyStore.ts';

function memoryKeyStore(): AiKeyStore {
  let key: string | null = null;
  return {
    read: async () => key,
    write: async (next) => {
      key = next;
    },
    clear: async () => {
      key = null;
    },
  };
}

const call = (app: ReturnType<typeof createApp>, method: string, url: string, body?: unknown) =>
  app.request(url, {
    method,
    headers: { 'x-vault-app': '1', 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

describe('AI routes', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'ai-routes-test-'));
    await initVaults(root);
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('starts off and refuses the connection check until turned on', async () => {
    const app = createApp({ aiKeyStore: memoryKeyStore() });
    expect(await (await call(app, 'GET', '/api/ai/settings')).json()).toEqual({
      enabled: false,
      keyStorage: 'app',
      hasSavedKey: false,
    });

    const check = await call(app, 'POST', '/api/ai/check');
    expect(check.status).toBe(403);
    expect(((await check.json()) as { error: string }).error).toContain('turned off');
  });

  it('saves a key but never sends it back', async () => {
    const app = createApp({ aiKeyStore: memoryKeyStore() });
    const saved = await call(app, 'PUT', '/api/ai/key', { key: ' sk-ant-secret-123 ' });
    const text = await saved.text();
    expect(saved.status).toBe(200);
    expect(text).not.toContain('sk-ant-secret');
    expect(JSON.parse(text)).toMatchObject({ hasSavedKey: true });

    const cleared = await call(app, 'DELETE', '/api/ai/key');
    expect(await cleared.json()).toMatchObject({ hasSavedKey: false });
  });

  it('remembers the on/off switch and validates it', async () => {
    const app = createApp({ aiKeyStore: memoryKeyStore() });
    expect(await (await call(app, 'PUT', '/api/ai/settings', { enabled: true })).json()).toMatchObject({
      enabled: true,
    });
    expect((await call(app, 'PUT', '/api/ai/settings', { enabled: 'yes' })).status).toBe(400);
  });

  it('without a key store (dev), uses the environment and refuses to store keys', async () => {
    const app = createApp();
    expect(await (await call(app, 'GET', '/api/ai/settings')).json()).toMatchObject({
      keyStorage: 'environment',
      hasSavedKey: false,
    });
    expect((await call(app, 'PUT', '/api/ai/key', { key: 'sk-ant-x' })).status).toBe(400);
  });
});
