// Where the Anthropic API key lives. The server never imports Electron, so the
// desktop shell hands in the encryption (Electron's safeStorage, tied to the
// Windows login) through `KeyCipher`. `npm run dev` has no key store at all;
// there the SDK finds credentials in the environment instead.

import * as fs from 'node:fs/promises';
import { VaultError, writeFileAtomic } from '../vault.ts';

export interface AiKeyStore {
  /** The saved key, or null when none has been saved. */
  read(): Promise<string | null>;
  write(key: string): Promise<void>;
  clear(): Promise<void>;
}

export interface KeyCipher {
  encrypt(plainText: string): Buffer;
  decrypt(encrypted: Buffer): string;
}

/** A key kept encrypted in one file; only base64 ciphertext touches the disk. */
export function encryptedFileKeyStore(file: string, cipher: KeyCipher): AiKeyStore {
  return {
    async read() {
      let stored: string;
      try {
        stored = await fs.readFile(file, 'utf8');
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw err;
      }
      try {
        return cipher.decrypt(Buffer.from(stored, 'base64'));
      } catch {
        // E.g. the file was copied from another Windows account.
        throw new VaultError(
          500,
          'The saved API key could not be decrypted on this computer. Remove it in Settings and paste it again.',
        );
      }
    },
    async write(key) {
      await writeFileAtomic(file, cipher.encrypt(key).toString('base64'));
    },
    async clear() {
      await fs.rm(file, { force: true });
    },
  };
}

const MAX_KEY_LENGTH = 512;

/** Validate a pasted key (untrusted input) and return it trimmed. */
export function parseApiKey(input: string): string {
  const key = input.trim();
  if (key === '') throw new VaultError(400, 'Paste an API key first.');
  if (key.length > MAX_KEY_LENGTH || /\s/.test(key)) {
    throw new VaultError(
      400,
      'That doesn’t look like an API key: it should be one unbroken line of letters, numbers and dashes.',
    );
  }
  return key;
}
