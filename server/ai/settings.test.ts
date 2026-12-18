import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AI_SETTINGS_FILE, readAiSettings, writeAiSettings } from './settings.ts';

describe('AI settings', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'ai-settings-test-'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('is off until turned on, and remembers the choice', async () => {
    expect(await readAiSettings(root)).toEqual({ enabled: false });
    await writeAiSettings(root, { enabled: true });
    expect(await readAiSettings(root)).toEqual({ enabled: true });
  });

  it('falls back to off when the file is broken or malformed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await writeFile(path.join(root, AI_SETTINGS_FILE), '{ not json');
    expect(await readAiSettings(root)).toEqual({ enabled: false });
    await writeFile(path.join(root, AI_SETTINGS_FILE), '{"enabled":"yes"}');
    expect(await readAiSettings(root)).toEqual({ enabled: false });
  });
});
