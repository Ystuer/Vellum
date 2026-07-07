// YAML frontmatter as the app's structured-data layer (PROJECT.md §8).
// Parsed with the yaml package's default schema — plain data only, no custom
// type instantiation (§9.1). Rewriting frontmatter re-stringifies it, so
// comments inside the block don't survive panel edits.

import { parse, stringify } from 'yaml';

export interface FrontmatterSplit {
  /** YAML text between the fences, or null when the note has none. */
  raw: string | null;
  /** Note content after the closing fence. */
  body: string;
  /** Index of `body` within the full note content. */
  bodyOffset: number;
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

export function splitFrontmatter(content: string): FrontmatterSplit {
  const match = FRONTMATTER.exec(content);
  if (match === null) return { raw: null, body: content, bodyOffset: 0 };
  return { raw: match[1], body: content.slice(match[0].length), bodyOffset: match[0].length };
}

export type Properties = Record<string, unknown>;

/** Parse a frontmatter block; null when it isn't a YAML mapping. */
export function parseProperties(raw: string): Properties | null {
  let data: unknown;
  try {
    data = parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;
  return data as Properties;
}

/** Swap the note's frontmatter for `data`; empty data removes the block. */
export function replaceFrontmatter(content: string, data: Properties): string {
  const { body } = splitFrontmatter(content);
  if (Object.keys(data).length === 0) return body;
  return `---\n${stringify(data).trimEnd()}\n---\n${body}`;
}
