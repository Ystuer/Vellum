import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readAttachment, saveAttachment } from './attachments.ts';
import { listTree } from './vault.ts';

let vaultDir: string;
const pngBytes = Buffer.from('89504e470d0a1a0a', 'hex'); // PNG magic
const pngBase64 = pngBytes.toString('base64');

beforeEach(async () => {
  vaultDir = await mkdtemp(path.join(tmpdir(), 'vault-test-'));
});

afterEach(async () => {
  await rm(vaultDir, { recursive: true, force: true });
});

describe('attachments', () => {
  it('stores an image under a timestamp name and reads it back', async () => {
    const { fileName } = await saveAttachment(vaultDir, 'portrait.PNG', pngBase64);
    expect(fileName).toMatch(/^\d{8}-\d{6}\.png$/);
    const { data, contentType } = await readAttachment(vaultDir, fileName);
    expect(contentType).toBe('image/png');
    expect(data.equals(pngBytes)).toBe(true);
  });

  it('suffixes same-second collisions instead of overwriting', async () => {
    const first = await saveAttachment(vaultDir, 'a.png', pngBase64);
    const second = await saveAttachment(vaultDir, 'b.png', pngBase64);
    expect(second.fileName).not.toBe(first.fileName);
  });

  it('rejects non-image extensions and empty payloads', async () => {
    await expect(saveAttachment(vaultDir, 'evil.exe', pngBase64)).rejects.toMatchObject({
      status: 400,
    });
    await expect(saveAttachment(vaultDir, 'note.md', pngBase64)).rejects.toMatchObject({
      status: 400,
    });
    await expect(saveAttachment(vaultDir, 'empty.png', '')).rejects.toMatchObject({
      status: 400,
    });
  });

  it('rejects traversal in attachment reads', async () => {
    await expect(readAttachment(vaultDir, '../secret.png')).rejects.toMatchObject({
      status: 400,
    });
    await expect(readAttachment(vaultDir, '..\\secret.png')).rejects.toMatchObject({
      status: 400,
    });
    await expect(readAttachment(vaultDir, 'missing.png')).rejects.toMatchObject({ status: 404 });
  });

  it('keeps the attachments folder out of the note tree', async () => {
    await saveAttachment(vaultDir, 'a.png', pngBase64);
    expect(await listTree(vaultDir)).toEqual([]);
  });
});
