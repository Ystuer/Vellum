import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { Backlink } from '../shared/types.ts';
import { snippetAround } from './snippet.ts';
import { resolveNotePath, walkMarkdownFiles } from './vault.ts';
import { findFirstLinkTo } from './wikilinks.ts';

/** Every note containing a wikilink to `relPath`, with a one-line snippet. */
export async function findBacklinks(vaultDir: string, relPath: string): Promise<Backlink[]> {
  resolveNotePath(vaultDir, relPath); // validate before scanning
  const backlinks: Backlink[] = [];
  for (const file of await walkMarkdownFiles(vaultDir)) {
    const linkRelPath = path.relative(vaultDir, file).split(path.sep).join('/');
    if (linkRelPath === relPath) continue;
    const content = await fs.readFile(file, 'utf8');
    const index = findFirstLinkTo(content, relPath);
    if (index === null) continue;
    backlinks.push({
      path: linkRelPath,
      name: linkRelPath.replace(/\.md$/, '').split('/').pop() ?? linkRelPath,
      snippet: snippetAround(content, index),
    });
  }
  return backlinks;
}
