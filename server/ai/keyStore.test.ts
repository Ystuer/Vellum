import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { encryptedFileKeyStore, parseApiKey, type KeyCipher } from './keyStore.ts';

// Stand-in for Electron's safeStorage: reversible, and visibly not plain text.
const fakeCipher: KeyCipher = {
  encrypt: (plainText) => Buffer.from(`enc:${[...plainText].reverse().join('')}`),
  decrypt: (encrypted) => {
    const text = encrypted.toString();
    if (!text.startsWith('enc:')) throw new Error('not ours');
    return [...text.slice(4)].reverse().join('');
  },
};

describe('encrypted key store', () => {
  let dir: string;
  let file: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'ai-key-test-'));
    file = path.join(dir, 'ai-key');
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('saves, reads back and clears a key without writing it in plain text', async () => {
    const store = encryptedFileKeyStore(file, fakeCipher);
    expect(await store.read()).toBeNull();

    await store.write('sk-ant-secret-123');
    expect(await readFile(file, 'utf8')).not.toContain('sk-ant-secret-123');
    expect(await store.read()).toBe('sk-ant-secret-123');

    await store.clear();
    expect(await store.read()).toBeNull();
    await store.clear(); // clearing twice is fine
  });

  it('reports a key it cannot decrypt instead of returning garbage', async () => {
    await writeFile(file, Buffer.from('from another account').toString('base64'));
    await expect(encryptedFileKeyStore(file, fakeCipher).read()).rejects.toMatchObject({
      status: 500,
      message: expect.stringContaining('could not be decrypted'),
    });
  });
});

describe('parseApiKey', () => {
  it('trims a pasted key', () => {
    expect(parseApiKey('  sk-ant-abc \n')).toBe('sk-ant-abc');
  });

  it('rejects empty, multi-word and oversized input', () => {
    for (const input of ['', '   ', 'sk-ant abc', 'x'.repeat(513)]) {
      expect(() => parseApiKey(input)).toThrowError(expect.objectContaining({ status: 400 }));
    }
  });
});
