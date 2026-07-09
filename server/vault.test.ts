import { mkdtemp, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createFolder,
  createNote,
  deleteFolder,
  deleteNote,
  findBacklinks,
  listTree,
  readNote,
  renameNote,
  resolveVaultPath,
  writeNote,
} from './vault.ts';

let vaultDir: string;

beforeEach(async () => {
  vaultDir = await mkdtemp(path.join(tmpdir(), 'vault-test-'));
});

afterEach(async () => {
  await rm(vaultDir, { recursive: true, force: true });
});

describe('resolveVaultPath', () => {
  it('resolves paths inside the vault', () => {
    expect(resolveVaultPath(vaultDir, 'note.md')).toBe(path.join(vaultDir, 'note.md'));
    expect(resolveVaultPath(vaultDir, '01 Characters/Kaelith Vane.md')).toBe(
      path.join(vaultDir, '01 Characters', 'Kaelith Vane.md'),
    );
  });

  // Traversal attempts must fail — tested explicitly (docs/PROJECT.md §9.2).
  it.each([
    '..',
    '../outside.md',
    'notes/../../outside.md',
    '..\\outside.md',
    'notes\\outside.md',
    '/etc/passwd',
    'C:/Windows/system.ini',
    'C:\\Windows\\system.ini',
    'notes/./note.md',
    '',
    'con:.md',
  ])('rejects %j', (attempt) => {
    expect(() => resolveVaultPath(vaultDir, attempt)).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
  });

  it('rejects control characters and Windows-invalid names', () => {
    expect(() => resolveVaultPath(vaultDir, 'a\tb.md')).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
    expect(() => resolveVaultPath(vaultDir, 'what?.md')).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
    expect(() => resolveVaultPath(vaultDir, ' padded.md')).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
  });
});

describe('note operations', () => {
  it('create → read round-trips, creating parent folders', async () => {
    await createNote(vaultDir, '02 World/Thornwick.md', '# Thornwick\n');
    const note = await readNote(vaultDir, '02 World/Thornwick.md');
    expect(note.content).toBe('# Thornwick\n');
    expect(note.mtimeMs).toBeGreaterThan(0);
  });

  it('create fails with 409 if the note exists', async () => {
    await createNote(vaultDir, 'note.md');
    await expect(createNote(vaultDir, 'note.md')).rejects.toMatchObject({ status: 409 });
  });

  it('rejects non-.md paths for note operations', async () => {
    await expect(readNote(vaultDir, 'secrets.txt')).rejects.toMatchObject({ status: 400 });
    await expect(createNote(vaultDir, 'evil.exe')).rejects.toMatchObject({ status: 400 });
  });

  it('write saves content and returns the new mtime', async () => {
    await createNote(vaultDir, 'note.md', 'v1');
    const { mtimeMs } = await writeNote(vaultDir, 'note.md', 'v2');
    expect((await readNote(vaultDir, 'note.md')).content).toBe('v2');
    expect((await stat(path.join(vaultDir, 'note.md'))).mtimeMs).toBe(mtimeMs);
  });

  it('write leaves no temp files behind', async () => {
    await createNote(vaultDir, 'note.md', 'v1');
    await writeNote(vaultDir, 'note.md', 'v2');
    expect(await listTree(vaultDir)).toEqual([{ kind: 'file', name: 'note', path: 'note.md' }]);
  });

  it('write fails with 409 when the file changed on disk', async () => {
    await createNote(vaultDir, 'note.md', 'v1');
    const base = await readNote(vaultDir, 'note.md');
    // Simulate an external edit by bumping the file's mtime.
    const later = new Date(Date.now() + 5000);
    await utimes(path.join(vaultDir, 'note.md'), later, later);
    await expect(writeNote(vaultDir, 'note.md', 'v2', base.mtimeMs)).rejects.toMatchObject({
      status: 409,
    });
    expect((await readNote(vaultDir, 'note.md')).content).toBe('v1');
  });

  it('write fails with 404 for a note that does not exist', async () => {
    await expect(writeNote(vaultDir, 'missing.md', 'x')).rejects.toMatchObject({ status: 404 });
  });

  it('rename moves the note and refuses to overwrite', async () => {
    await createNote(vaultDir, 'old.md', 'body');
    await renameNote(vaultDir, 'old.md', 'folder/new.md');
    expect(await readFile(path.join(vaultDir, 'folder', 'new.md'), 'utf8')).toBe('body');

    await createNote(vaultDir, 'other.md');
    await expect(renameNote(vaultDir, 'other.md', 'folder/new.md')).rejects.toMatchObject({
      status: 409,
    });
  });

  it('rename updates wikilinks in other notes and reports the count', async () => {
    await createNote(vaultDir, '01 Characters/Kaelith Vane.md', '# Kaelith');
    await createNote(vaultDir, 'Session 12.md', 'With [[Kaelith Vane]] at the archive.');
    await createNote(vaultDir, 'Thornwick.md', 'No links to the ranger here.');

    const { linksUpdated } = await renameNote(
      vaultDir,
      '01 Characters/Kaelith Vane.md',
      '01 Characters/Kae Vane.md',
    );
    expect(linksUpdated).toBe(1);
    expect((await readNote(vaultDir, 'Session 12.md')).content).toBe(
      'With [[Kae Vane]] at the archive.',
    );
    expect((await readNote(vaultDir, 'Thornwick.md')).content).toBe(
      'No links to the ranger here.',
    );
  });

  it('rename out of a folder leaves the now-empty folder in place', async () => {
    await createNote(vaultDir, 'a/b/deep.md', 'x');
    await renameNote(vaultDir, 'a/b/deep.md', 'deep.md');
    // Folders are first-class — emptying one does not remove it.
    expect(await listTree(vaultDir)).toEqual([
      { kind: 'folder', name: 'a', path: 'a', children: [
        { kind: 'folder', name: 'b', path: 'a/b', children: [] },
      ] },
      { kind: 'file', name: 'deep', path: 'deep.md' },
    ]);
  });

  it('delete leaves emptied parent folders in place', async () => {
    await createNote(vaultDir, 'a/one.md');
    await createNote(vaultDir, 'a/two.md');
    await deleteNote(vaultDir, 'a/one.md');
    await deleteNote(vaultDir, 'a/two.md');
    expect(await listTree(vaultDir)).toEqual([
      { kind: 'folder', name: 'a', path: 'a', children: [] },
    ]);
  });

  it('delete removes the note; deleting a missing note is 404', async () => {
    await createNote(vaultDir, 'note.md');
    await deleteNote(vaultDir, 'note.md');
    await expect(readNote(vaultDir, 'note.md')).rejects.toMatchObject({ status: 404 });
    await expect(deleteNote(vaultDir, 'note.md')).rejects.toMatchObject({ status: 404 });
  });
});

describe('createFolder & deleteFolder', () => {
  it('creates an empty folder (with parents) that shows in the tree', async () => {
    await createFolder(vaultDir, 'Campaign/NPCs');
    expect(await listTree(vaultDir)).toEqual([
      {
        kind: 'folder',
        name: 'Campaign',
        path: 'Campaign',
        children: [{ kind: 'folder', name: 'NPCs', path: 'Campaign/NPCs', children: [] }],
      },
    ]);
  });

  it('rejects creating a folder that already exists', async () => {
    await createFolder(vaultDir, 'Places');
    await expect(createFolder(vaultDir, 'Places')).rejects.toMatchObject({ status: 409 });
  });

  it('rejects traversal in folder paths', async () => {
    await expect(createFolder(vaultDir, '../escape')).rejects.toMatchObject({ status: 400 });
  });

  it('deletes an empty folder', async () => {
    await createFolder(vaultDir, 'Empty');
    await deleteFolder(vaultDir, 'Empty');
    expect(await listTree(vaultDir)).toEqual([]);
  });

  it('refuses to delete a non-empty folder (409) and keeps its notes', async () => {
    await createNote(vaultDir, 'Keep/note.md', 'body');
    await expect(deleteFolder(vaultDir, 'Keep')).rejects.toMatchObject({ status: 409 });
    expect(await readNote(vaultDir, 'Keep/note.md')).toMatchObject({ content: 'body' });
  });

  it('deleting a missing folder is 404', async () => {
    await expect(deleteFolder(vaultDir, 'Nope')).rejects.toMatchObject({ status: 404 });
  });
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

describe('listTree', () => {
  it('lists folders first, ignores non-md files and dot entries', async () => {
    await createNote(vaultDir, 'Zeta.md');
    await createNote(vaultDir, '01 Characters/Kaelith Vane.md');
    await writeFile(path.join(vaultDir, 'image.png'), 'not markdown');
    await writeFile(path.join(vaultDir, '.hidden'), 'ignored');

    expect(await listTree(vaultDir)).toEqual([
      {
        kind: 'folder',
        name: '01 Characters',
        path: '01 Characters',
        children: [
          { kind: 'file', name: 'Kaelith Vane', path: '01 Characters/Kaelith Vane.md' },
        ],
      },
      { kind: 'file', name: 'Zeta', path: 'Zeta.md' },
    ]);
  });
});
