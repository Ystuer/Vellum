import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { searchVault } from './search.ts';
import { createNote } from './vault.ts';

let vaultDir: string;

beforeEach(async () => {
  vaultDir = await mkdtemp(path.join(tmpdir(), 'vault-test-'));
  await createNote(vaultDir, 'Thornwick.md', 'A ranger town at the edge of the Reach.');
  await createNote(
    vaultDir,
    '01 Characters/Kaelith Vane.md',
    'Raised by the ranger conclave of [[Thornwick]].\nTracks the collector.',
  );
  await createNote(vaultDir, 'Sessions/Session 12.md', 'The party reached the sunken archive.');
});

afterEach(async () => {
  await rm(vaultDir, { recursive: true, force: true });
});

describe('searchVault', () => {
  it('matches content case-insensitively with a snippet around the hit', async () => {
    const results = await searchVault(vaultDir, 'RANGER');
    expect(results.map((r) => r.path).sort()).toEqual([
      '01 Characters/Kaelith Vane.md',
      'Thornwick.md',
    ]);
    const kaelith = results.find((r) => r.path.includes('Kaelith'));
    expect(kaelith?.snippet).toContain('ranger conclave');
  });

  it('requires every term to match (name or content)', async () => {
    expect(await searchVault(vaultDir, 'ranger collector')).toMatchObject([
      { path: '01 Characters/Kaelith Vane.md' },
    ]);
    expect(await searchVault(vaultDir, 'ranger dragon')).toEqual([]);
  });

  it('ranks name matches before content-only matches', async () => {
    const results = await searchVault(vaultDir, 'thornwick');
    expect(results.map((r) => r.path)).toEqual([
      'Thornwick.md',
      '01 Characters/Kaelith Vane.md',
    ]);
  });

  it('name-only matches get an empty snippet', async () => {
    const results = await searchVault(vaultDir, 'session');
    expect(results).toMatchObject([{ path: 'Sessions/Session 12.md', snippet: '' }]);
  });

  it('returns nothing for an empty or whitespace query', async () => {
    expect(await searchVault(vaultDir, '')).toEqual([]);
    expect(await searchVault(vaultDir, '   ')).toEqual([]);
  });
});
