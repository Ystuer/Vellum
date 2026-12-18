import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { SearchResult } from '../shared/types.ts';
import { snippetAround } from './snippet.ts';
import { walkMarkdownFiles } from './vault.ts';

// Enough for a switcher list; full-text search is not a paginated browser.
const SEARCH_RESULT_LIMIT = 50;

/**
 * Full-text search: every whitespace-separated term must appear
 * (case-insensitively) in the note's name or content. Notes whose name
 * matches rank first.
 */
export async function searchVault(vaultDir: string, query: string): Promise<SearchResult[]> {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const nameHits: SearchResult[] = [];
  const contentHits: SearchResult[] = [];
  for (const file of await walkMarkdownFiles(vaultDir)) {
    const relPath = path.relative(vaultDir, file).split(path.sep).join('/');
    const name = relPath.replace(/\.md$/, '').split('/').pop() ?? relPath;
    const nameLower = name.toLowerCase();
    const content = await fs.readFile(file, 'utf8');
    const contentLower = content.toLowerCase();

    if (!terms.every((term) => nameLower.includes(term) || contentLower.includes(term))) continue;

    let snippetIndex = -1;
    for (const term of terms) {
      const index = contentLower.indexOf(term);
      if (index !== -1 && (snippetIndex === -1 || index < snippetIndex)) snippetIndex = index;
    }
    const result: SearchResult = {
      path: relPath,
      name,
      snippet: snippetIndex === -1 ? '' : snippetAround(content, snippetIndex),
    };
    if (terms.every((term) => nameLower.includes(term))) nameHits.push(result);
    else contentHits.push(result);

    if (nameHits.length + contentHits.length >= SEARCH_RESULT_LIMIT) break;
  }
  return [...nameHits, ...contentHits];
}
