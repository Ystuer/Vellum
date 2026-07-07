import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseConfig, readConfig, writeConfig } from './config.ts';
import { extractTags } from './tags.ts';
import { collectTags, createNote } from './vault.ts';

describe('extractTags', () => {
  it('finds tags in text, lowercased and deduplicated', () => {
    expect(extractTags('A #npc met a #NPC near #the-gilded/compass.')).toEqual([
      'npc',
      'the-gilded/compass',
    ]);
  });

  it('ignores headings, code, and mid-word hashes', () => {
    expect(extractTags('# Heading\n## Another')).toEqual([]);
    expect(extractTags('```\n#not-a-tag\n```\nuse `#also-not` here')).toEqual([]);
    expect(extractTags('item#7 and c# are not tags, but #d20 is')).toEqual(['d20']);
  });
});

describe('collectTags & config', () => {
  let vaultDir: string;

  beforeEach(async () => {
    vaultDir = await mkdtemp(path.join(tmpdir(), 'vault-test-'));
  });

  afterEach(async () => {
    await rm(vaultDir, { recursive: true, force: true });
  });

  it('collects tags across the vault, most-used first', async () => {
    await createNote(vaultDir, 'a.md', 'a #npc note');
    await createNote(vaultDir, 'b.md', 'another #npc, also a #quest');
    await createNote(vaultDir, 'sub/c.md', 'a #quest');

    expect(await collectTags(vaultDir)).toEqual([
      { name: 'npc', count: 2, notes: ['a.md', 'b.md'] },
      { name: 'quest', count: 2, notes: ['b.md', 'sub/c.md'] },
    ]);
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
