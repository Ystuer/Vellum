import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findBacklinks } from './backlinks.ts';
import { createNote } from './vault.ts';

let vaultDir: string;

beforeEach(async () => {
  vaultDir = await mkdtemp(path.join(tmpdir(), 'vault-test-'));
});

afterEach(async () => {
  await rm(vaultDir, { recursive: true, force: true });
});

describe('findBacklinks', () => {
  it('finds notes linking by name or path, with a snippet; ignores self-links', async () => {
    await createNote(vaultDir, '01 Characters/Kaelith Vane.md', 'I am [[Kaelith Vane]].');
    await createNote(vaultDir, 'Session 12.md', 'Then [[Kaelith Vane|Kael]] scouted ahead.');
    await createNote(vaultDir, 'Thornwick.md', 'Home of [[01 Characters/Kaelith Vane]].');
    await createNote(vaultDir, 'Unrelated.md', 'Links to [[Wren Tallow]] only.');

    const backlinks = await findBacklinks(vaultDir, '01 Characters/Kaelith Vane.md');
    expect(backlinks.map((b) => b.path).sort()).toEqual(['Session 12.md', 'Thornwick.md']);
    expect(backlinks.find((b) => b.path === 'Session 12.md')?.snippet).toBe(
      'Then [[Kaelith Vane|Kael]] scouted ahead.',
    );
    expect(backlinks.every((b) => b.name === b.path.replace(/\.md$/, ''))).toBe(true);
  });

  it('returns an empty list when nothing links to the note', async () => {
    await createNote(vaultDir, 'Lonely.md', 'No one links here.');
    expect(await findBacklinks(vaultDir, 'Lonely.md')).toEqual([]);
  });

  it('rejects traversal attempts before scanning', async () => {
    await expect(findBacklinks(vaultDir, '../outside.md')).rejects.toMatchObject({
      status: 400,
    });
  });
});
