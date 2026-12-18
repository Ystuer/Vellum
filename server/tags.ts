// #tags anywhere in note text, excluding code, and the vault-wide tag index.

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { TagInfo } from '../shared/types.ts';
import { walkMarkdownFiles } from './vault.ts';

const TAG = /(^|[^\w#])#([A-Za-z][\w/-]*)/g;

/** Unique lowercased tags in a note, skipping fenced blocks and inline code. */
export function extractTags(content: string): string[] {
  const tags = new Set<string>();
  let inFence = false;
  for (const line of content.split('\n')) {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const withoutInlineCode = line.replace(/`[^`]*`/g, '');
    for (const match of withoutInlineCode.matchAll(TAG)) {
      tags.add(match[2].toLowerCase());
    }
  }
  return [...tags].sort();
}

/** All #tags in the vault with the notes that carry them, most-used first. */
export async function collectTags(vaultDir: string): Promise<TagInfo[]> {
  const byTag = new Map<string, string[]>();
  for (const file of await walkMarkdownFiles(vaultDir)) {
    const relPath = path.relative(vaultDir, file).split(path.sep).join('/');
    for (const tag of extractTags(await fs.readFile(file, 'utf8'))) {
      const notes = byTag.get(tag) ?? [];
      notes.push(relPath);
      byTag.set(tag, notes);
    }
  }
  return [...byTag.entries()]
    .map(([name, notes]) => ({ name, count: notes.length, notes }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
