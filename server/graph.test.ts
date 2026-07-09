import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildGraph } from './graph.ts';
import { createNote } from './vault.ts';

let vaultDir: string;

beforeEach(async () => {
  vaultDir = await mkdtemp(path.join(tmpdir(), 'vault-test-'));
});

afterEach(async () => {
  await rm(vaultDir, { recursive: true, force: true });
});

describe('buildGraph', () => {
  it('resolves name- and path-style links case-insensitively', async () => {
    await createNote(vaultDir, 'Thornwick.md', 'The conclave answers to [[kaelith vane]].');
    await createNote(
      vaultDir,
      '01 Characters/Kaelith Vane.md',
      'Raised in [[Thornwick]]. Full-path link: [[01 characters/darrow vane]].',
    );
    await createNote(vaultDir, '01 Characters/Darrow Vane.md', 'Lost at sea.');

    const graph = await buildGraph(vaultDir);
    expect(graph.nodes.map((n) => n.path).sort()).toEqual([
      '01 Characters/Darrow Vane.md',
      '01 Characters/Kaelith Vane.md',
      'Thornwick.md',
    ]);
    expect(graph.links).toEqual(
      expect.arrayContaining([
        { source: 'Thornwick.md', target: '01 Characters/Kaelith Vane.md' },
        { source: '01 Characters/Kaelith Vane.md', target: 'Thornwick.md' },
        { source: '01 Characters/Kaelith Vane.md', target: '01 Characters/Darrow Vane.md' },
      ]),
    );
    expect(graph.links).toHaveLength(3);
  });

  it('skips unresolved links, self-links, embeds, and duplicate edges', async () => {
    await createNote(
      vaultDir,
      'A.md',
      '[[Nowhere]] and [[A]] and ![[image.png]] and [[B]] again [[B|alias]] [[B#anchor]].',
    );
    await createNote(vaultDir, 'B.md', '');

    const graph = await buildGraph(vaultDir);
    expect(graph.links).toEqual([{ source: 'A.md', target: 'B.md' }]);
  });

  it('returns an empty graph for an empty vault', async () => {
    expect(await buildGraph(vaultDir)).toEqual({ nodes: [], links: [] });
  });
});
