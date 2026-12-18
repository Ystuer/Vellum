import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultError } from './vault.ts';
import {
  createVault,
  listVaults,
  migrateLegacyVault,
  resolveVaultDir,
  validateVaultName,
} from './vaultRegistry.ts';

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'vaults-test-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const exists = async (p: string): Promise<boolean> => {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
};

describe('validateVaultName', () => {
  it('accepts plain names', () => {
    expect(() => validateVaultName('Homebrew Campaign')).not.toThrow();
    expect(() => validateVaultName('vault')).not.toThrow();
  });

  // A vault name is a single folder segment, so anything that could nest or
  // traverse must be rejected (docs/PROJECT.md §9.2).
  it.each(['', '   ', '.', '..', '.hidden', 'a/b', 'a\\b', 'has:colon', 'trailing.', ' spaced'])(
    'rejects %j',
    (name) => {
      expect(() => validateVaultName(name)).toThrow(VaultError);
    },
  );

  it('rejects non-strings', () => {
    expect(() => validateVaultName(42 as unknown)).toThrow(VaultError);
  });
});

describe('resolveVaultDir', () => {
  it('joins a valid name onto the root', () => {
    expect(resolveVaultDir(root, 'Campaign A')).toBe(path.join(root, 'Campaign A'));
  });

  it('throws on a traversal attempt instead of escaping the root', () => {
    expect(() => resolveVaultDir(root, '../evil')).toThrow(VaultError);
  });
});

describe('listVaults', () => {
  it('returns an empty list for a missing root', async () => {
    expect(await listVaults(path.join(root, 'nope'))).toEqual([]);
  });

  it('lists subfolders sorted, skipping files and dot entries', async () => {
    await mkdir(path.join(root, 'Beta'));
    await mkdir(path.join(root, 'alpha'));
    await mkdir(path.join(root, '.hidden'));
    await writeFile(path.join(root, '.active-vault'), 'Beta\n');
    await writeFile(path.join(root, 'notes.md'), '# stray');
    expect(await listVaults(root)).toEqual(['alpha', 'Beta']);
  });
});

describe('createVault', () => {
  it('creates a new empty vault folder', async () => {
    await createVault(root, 'New Vault');
    expect(await exists(path.join(root, 'New Vault'))).toBe(true);
  });

  it('refuses to overwrite an existing vault (409)', async () => {
    await createVault(root, 'Dup');
    await expect(createVault(root, 'Dup')).rejects.toMatchObject({ status: 409 });
  });

  it('rejects an invalid name (400) without creating anything', async () => {
    await expect(createVault(root, '../escape')).rejects.toMatchObject({ status: 400 });
  });
});

describe('migrateLegacyVault', () => {
  it('adopts a legacy vault folder into the root, keeping its notes', async () => {
    const legacy = path.join(root, '..', path.basename(root) + '-legacy');
    await mkdir(legacy, { recursive: true });
    await writeFile(path.join(legacy, 'The Sickle.md'), '# The Sickle');
    try {
      await migrateLegacyVault(legacy, root);
      const moved = path.join(root, path.basename(legacy));
      expect(await exists(moved)).toBe(true);
      expect(await exists(path.join(moved, 'The Sickle.md'))).toBe(true);
      expect(await exists(legacy)).toBe(false);
    } finally {
      await rm(legacy, { recursive: true, force: true });
    }
  });

  it('does nothing when the destination already exists', async () => {
    const legacy = path.join(root, '..', path.basename(root) + '-legacy2');
    await mkdir(legacy, { recursive: true });
    await writeFile(path.join(legacy, 'legacy.md'), 'old');
    await mkdir(path.join(root, path.basename(legacy)));
    try {
      await migrateLegacyVault(legacy, root);
      // Legacy folder is left untouched; nothing is overwritten.
      expect(await exists(path.join(legacy, 'legacy.md'))).toBe(true);
    } finally {
      await rm(legacy, { recursive: true, force: true });
    }
  });

  it('does nothing when the legacy folder is absent', async () => {
    await expect(
      migrateLegacyVault(path.join(root, 'ghost'), root),
    ).resolves.toBeUndefined();
  });
});
