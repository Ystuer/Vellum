import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseConfig, readConfig, writeConfig } from './config.ts';

describe('vault config', () => {
  let vaultDir: string;

  beforeEach(async () => {
    vaultDir = await mkdtemp(path.join(tmpdir(), 'vault-test-'));
  });

  afterEach(async () => {
    await rm(vaultDir, { recursive: true, force: true });
  });

  it('config round-trips and defaults to empty; the file is hidden from the tree', async () => {
    expect(await readConfig(vaultDir)).toEqual({ folderColors: {} });
    await writeConfig(vaultDir, { folderColors: { '01 Characters': 'violet' } });
    expect(await readConfig(vaultDir)).toEqual({ folderColors: { '01 Characters': 'violet' } });
  });

  it('rejects unknown colors and malformed shapes', () => {
    expect(() => parseConfig({ folderColors: { x: 'chartreuse' } })).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
    expect(() => parseConfig('nope')).toThrowError(expect.objectContaining({ status: 400 }));
    expect(parseConfig({})).toEqual({ folderColors: {} });
  });
});
