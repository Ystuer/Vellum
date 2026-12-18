// Multiple vaults under one managed root. Each immediate subfolder of the root
// is a vault; exactly one is "active" at a time and every /api route operates on
// it. The active choice is persisted (dot-file at the root) so a restart reopens
// the same vault. Names are single path segments — validated like note segments,
// so a vault name can never traverse out of the root (docs/PROJECT.md §9.1).

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { VaultError, writeFileAtomic } from './vault.ts';

const DEFAULT_VAULT = 'vault';
// Dot-prefixed so it is never mistaken for (or listed as) a vault.
const ACTIVE_FILE = '.active-vault';

// Windows-invalid characters; a vault name is one folder segment, so slashes
// (both kinds) are rejected too — no nesting, no traversal.
const invalidNameChars = /[<>:"|?*/\\]/;

function hasControlChars(name: string): boolean {
  for (let i = 0; i < name.length; i++) {
    const code = name.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

/** Validate an untrusted vault name. A name is a single safe folder segment. */
export function validateVaultName(name: unknown): asserts name is string {
  if (typeof name !== 'string' || name.trim() === '') {
    throw new VaultError(400, 'A vault name is required.');
  }
  if (name !== name.trim()) {
    throw new VaultError(400, 'A vault name cannot start or end with spaces.');
  }
  // Leading dot would hide the vault (dot entries are skipped) and collide with
  // the state file; trailing dot is invalid on Windows.
  if (name.startsWith('.')) {
    throw new VaultError(400, 'A vault name cannot start with a dot.');
  }
  if (name.endsWith('.')) {
    throw new VaultError(400, 'A vault name cannot end with a dot.');
  }
  if (invalidNameChars.test(name) || hasControlChars(name)) {
    throw new VaultError(400, 'A vault name cannot contain slashes or any of < > : " | ? *');
  }
}

export function resolveVaultDir(root: string, name: string): string {
  validateVaultName(name);
  return path.join(root, name);
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

/** Names of every vault (immediate non-dot subfolder of the root), sorted. */
export async function listVaults(root: string): Promise<string[]> {
  let entries;
  try {
    entries = await fs.readdir(root, { withFileTypes: true });
  } catch {
    return []; // root not created yet
  }
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export async function createVault(root: string, name: string): Promise<void> {
  const dir = resolveVaultDir(root, name);
  if (await exists(dir)) {
    throw new VaultError(409, `A vault named "${name}" already exists.`);
  }
  await fs.mkdir(dir, { recursive: true });
}

/**
 * Adopt a pre-existing single vault (the old ./vault layout) into the managed
 * root, once, on first setup. A no-op when the root already holds a same-named
 * vault or the legacy folder is gone. Same filesystem, so the rename is atomic.
 */
export async function migrateLegacyVault(legacyDir: string, root: string): Promise<void> {
  const dest = path.join(root, path.basename(legacyDir));
  if (path.resolve(legacyDir) === path.resolve(dest)) return;
  if ((await exists(legacyDir)) && !(await exists(dest))) {
    await fs.rename(legacyDir, dest);
  }
}

// ---- Active-vault controller: module state, one active vault per server ----

// Set once by initVaults(); the dev server and the desktop app use different roots.
let vaultsRoot = '';
let activeVault = DEFAULT_VAULT;

export function getVaultsRoot(): string {
  return vaultsRoot;
}

export function getActiveVault(): string {
  return activeVault;
}

export function activeVaultDir(): string {
  return path.join(vaultsRoot, activeVault);
}

async function readActive(): Promise<string | null> {
  try {
    const name = (await fs.readFile(path.join(vaultsRoot, ACTIVE_FILE), 'utf8')).trim();
    return name === '' ? null : name;
  } catch {
    return null;
  }
}

async function writeActive(name: string): Promise<void> {
  await writeFileAtomic(path.join(vaultsRoot, ACTIVE_FILE), name + '\n');
}

/**
 * Prepare the root at startup: create it, migrate a legacy single vault (when
 * `legacyVaultDir` is given), then pick the active vault (last used if it still
 * exists, else the default, else the first). Guarantees at least one vault exists.
 */
export async function initVaults(root: string, legacyVaultDir?: string): Promise<void> {
  vaultsRoot = path.resolve(root);
  await fs.mkdir(vaultsRoot, { recursive: true });
  // Only adopt the legacy folder when it lives outside the root (skip odd
  // configs where VAULT_DIR already points inside or at the root itself).
  if (
    legacyVaultDir !== undefined &&
    legacyVaultDir !== vaultsRoot &&
    path.dirname(legacyVaultDir) !== vaultsRoot
  ) {
    await migrateLegacyVault(legacyVaultDir, vaultsRoot);
  }
  let names = await listVaults(vaultsRoot);
  if (names.length === 0) {
    await createVault(vaultsRoot, DEFAULT_VAULT);
    names = [DEFAULT_VAULT];
  }
  const saved = await readActive();
  activeVault =
    saved !== null && names.includes(saved)
      ? saved
      : names.includes(DEFAULT_VAULT)
        ? DEFAULT_VAULT
        : names[0];
  await writeActive(activeVault);
}

export async function setActiveVault(name: string): Promise<void> {
  const dir = resolveVaultDir(vaultsRoot, name);
  if (!(await exists(dir))) {
    throw new VaultError(404, `Vault "${name}" does not exist.`);
  }
  activeVault = name;
  await writeActive(name);
}
