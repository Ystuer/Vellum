// Filesystem layer for the vault. Every path coming from the client goes
// through resolveVaultPath() — never join paths ad hoc (see docs/PROJECT.md §9.1).

import { randomBytes } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { Backlink, SearchResult, TagInfo, VaultNode } from '../shared/types.ts';
import { extractTags } from './tags.ts';
import { findFirstLinkTo, rewriteWikilinks } from './wikilinks.ts';

export class VaultError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Windows-invalid filename characters. Backslashes are rejected too:
// vault paths are canonical forward-slash paths.
const invalidSegmentChars = /[<>:"|?*\\]/;

// ASCII control characters (0x00–0x1f, 0x7f) are invalid in filenames.
function hasControlChars(segment: string): boolean {
  for (let i = 0; i < segment.length; i++) {
    const code = segment.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function validateSegment(segment: string, relPath: string) {
  if (segment === '' || segment === '.' || segment === '..') {
    throw new VaultError(
      400,
      `Invalid path "${relPath}": empty or relative segments are not allowed.`,
    );
  }
  if (invalidSegmentChars.test(segment) || hasControlChars(segment)) {
    throw new VaultError(
      400,
      `Invalid path "${relPath}": names cannot contain < > : " | ? * or backslashes.`,
    );
  }
  if (segment !== segment.trim() || segment.endsWith('.')) {
    throw new VaultError(
      400,
      `Invalid path "${relPath}": names cannot start or end with spaces or dots.`,
    );
  }
}

/**
 * Resolve a vault-relative note path to an absolute path, rejecting anything
 * that would escape the vault. Throws VaultError(400) on bad input.
 */
export function resolveVaultPath(vaultDir: string, relPath: string): string {
  if (typeof relPath !== 'string' || relPath === '') {
    throw new VaultError(400, 'A note path is required.');
  }
  const segments = relPath.split('/');
  for (const segment of segments) validateSegment(segment, relPath);

  const resolved = path.resolve(vaultDir, ...segments);
  // Defense in depth: segment validation should already make escape impossible.
  if (resolved !== vaultDir && !resolved.startsWith(vaultDir + path.sep)) {
    throw new VaultError(400, `Invalid path "${relPath}": outside the vault.`);
  }
  return resolved;
}

function resolveNotePath(vaultDir: string, relPath: string): string {
  if (!relPath.endsWith('.md')) {
    throw new VaultError(400, `Invalid note path "${relPath}": notes must end in .md.`);
  }
  return resolveVaultPath(vaultDir, relPath);
}

export async function listTree(vaultDir: string, relPath = ''): Promise<VaultNode[]> {
  const dir = relPath === '' ? vaultDir : resolveVaultPath(vaultDir, relPath);
  const entries = await fs.readdir(dir, { withFileTypes: true });

  const folders: VaultNode[] = [];
  const files: VaultNode[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    // attachments/ holds images, not notes — managed via its own endpoints.
    if (relPath === '' && entry.isDirectory() && entry.name === 'attachments') continue;
    const entryPath = relPath === '' ? entry.name : `${relPath}/${entry.name}`;
    if (entry.isDirectory()) {
      folders.push({
        kind: 'folder',
        name: entry.name,
        path: entryPath,
        children: await listTree(vaultDir, entryPath),
      });
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push({ kind: 'file', name: entry.name.slice(0, -3), path: entryPath });
    }
  }
  const byName = (a: VaultNode, b: VaultNode) =>
    a.name.localeCompare(b.name, undefined, { numeric: true });
  folders.sort(byName);
  files.sort(byName);
  return [...folders, ...files];
}

export async function readNote(vaultDir: string, relPath: string) {
  const file = resolveNotePath(vaultDir, relPath);
  try {
    const [content, stat] = await Promise.all([fs.readFile(file, 'utf8'), fs.stat(file)]);
    return { path: relPath, content, mtimeMs: stat.mtimeMs };
  } catch (err) {
    throw notFound(err, relPath);
  }
}

/**
 * Atomic save: write to a temp file in the same directory, then rename over
 * the target — a crash mid-write never corrupts the note. If baseMtimeMs is
 * given and the file changed on disk since then, fails with 409 instead of
 * overwriting the newer version.
 */
export async function writeNote(
  vaultDir: string,
  relPath: string,
  content: string,
  baseMtimeMs?: number,
): Promise<{ mtimeMs: number }> {
  const file = resolveNotePath(vaultDir, relPath);

  let stat;
  try {
    stat = await fs.stat(file);
  } catch (err) {
    throw notFound(err, relPath);
  }
  if (baseMtimeMs !== undefined && stat.mtimeMs !== baseMtimeMs) {
    throw new VaultError(
      409,
      `"${relPath}" changed on disk since it was opened. Reload the note before saving.`,
    );
  }

  await writeFileAtomic(file, content);
  return { mtimeMs: (await fs.stat(file)).mtimeMs };
}

export async function writeFileAtomic(file: string, content: string): Promise<void> {
  const tmp = `${file}.${randomBytes(6).toString('hex')}.tmp`;
  try {
    await fs.writeFile(tmp, content, 'utf8');
    await fs.rename(tmp, file);
  } catch (err) {
    await fs.rm(tmp, { force: true });
    throw err;
  }
}

export async function createNote(vaultDir: string, relPath: string, content = ''): Promise<void> {
  const file = resolveNotePath(vaultDir, relPath);
  await fs.mkdir(path.dirname(file), { recursive: true });
  try {
    // 'wx' fails if the file already exists — creating never overwrites.
    await fs.writeFile(file, content, { encoding: 'utf8', flag: 'wx' });
  } catch (err) {
    if (isErrno(err, 'EEXIST')) {
      throw new VaultError(409, `A note named "${relPath}" already exists.`);
    }
    throw err;
  }
}

/**
 * Create an (empty) folder. Folders are first-class: they persist until
 * explicitly deleted, so a vault can hold structure before its notes exist.
 * Parent folders are created as needed; an existing path is a 409.
 */
export async function createFolder(vaultDir: string, relPath: string): Promise<void> {
  const dir = resolveVaultPath(vaultDir, relPath);
  if (await exists(dir)) {
    throw new VaultError(409, `"${relPath}" already exists.`);
  }
  await fs.mkdir(dir, { recursive: true });
}

/** Delete an empty folder. Non-empty folders are refused (notes are never
 *  deleted as a side effect of removing a folder). */
export async function deleteFolder(vaultDir: string, relPath: string): Promise<void> {
  const dir = resolveVaultPath(vaultDir, relPath);
  try {
    await fs.rmdir(dir);
  } catch (err) {
    if (isErrno(err, 'ENOENT')) {
      throw new VaultError(404, `Folder "${relPath}" does not exist.`);
    }
    if (isErrno(err, 'ENOTEMPTY') || isErrno(err, 'EEXIST') || isErrno(err, 'EPERM')) {
      throw new VaultError(
        409,
        `Folder "${relPath}" is not empty. Move or delete its contents first.`,
      );
    }
    throw err;
  }
}

/**
 * Rename/move a note, then update every wikilink in the vault that pointed
 * at it (PROJECT.md §6: link consistency). Returns how many other files
 * were rewritten.
 */
export async function renameNote(
  vaultDir: string,
  relPath: string,
  newRelPath: string,
): Promise<{ linksUpdated: number }> {
  const from = resolveNotePath(vaultDir, relPath);
  const to = resolveNotePath(vaultDir, newRelPath);
  if (await exists(to)) {
    throw new VaultError(409, `A note named "${newRelPath}" already exists.`);
  }
  await fs.mkdir(path.dirname(to), { recursive: true });
  try {
    await fs.rename(from, to);
  } catch (err) {
    throw notFound(err, relPath);
  }
  const linksUpdated = await updateLinksAfterRename(vaultDir, relPath, newRelPath);
  return { linksUpdated };
}

async function updateLinksAfterRename(
  vaultDir: string,
  relPath: string,
  newRelPath: string,
): Promise<number> {
  let updated = 0;
  for (const file of await walkMarkdownFiles(vaultDir)) {
    const content = await fs.readFile(file, 'utf8');
    const rewritten = rewriteWikilinks(content, relPath, newRelPath);
    if (rewritten !== null) {
      await writeFileAtomic(file, rewritten);
      updated++;
    }
  }
  return updated;
}

// Absolute paths of every .md file in the vault (skipping dot entries).
export async function walkMarkdownFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walkMarkdownFiles(entryPath)));
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(entryPath);
  }
  return files;
}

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

// The line containing the link, trimmed to a readable length around it.
function snippetAround(content: string, index: number): string {
  const lineStart = content.lastIndexOf('\n', index) + 1;
  const lineEndRaw = content.indexOf('\n', index);
  const lineEnd = lineEndRaw === -1 ? content.length : lineEndRaw;
  const line = content.slice(lineStart, lineEnd).trim();
  if (line.length <= 140) return line;
  const offset = index - lineStart;
  const from = Math.max(0, offset - 60);
  const to = Math.min(line.length, offset + 80);
  return `${from > 0 ? '…' : ''}${line.slice(from, to).trim()}${to < line.length ? '…' : ''}`;
}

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

export async function deleteNote(vaultDir: string, relPath: string): Promise<void> {
  const file = resolveNotePath(vaultDir, relPath);
  try {
    await fs.unlink(file);
  } catch (err) {
    throw notFound(err, relPath);
  }
  // Folders are first-class and persist; an emptied folder stays until the
  // user deletes it explicitly.
}

async function exists(file: string): Promise<boolean> {
  try {
    await fs.stat(file);
    return true;
  } catch {
    return false;
  }
}

export function isErrno(err: unknown, code: string): boolean {
  return err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === code;
}

function notFound(err: unknown, relPath: string): unknown {
  if (isErrno(err, 'ENOENT')) {
    return new VaultError(404, `Note "${relPath}" does not exist.`);
  }
  return err;
}
