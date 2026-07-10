// Per-vault settings file. Lives inside the vault (dot-prefixed, so the tree
// ignores it) and travels with it — colors survive zipping or syncing the
// folder. Notes themselves are never touched (PROJECT.md §3.4).

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { NODE_COLORS, type NodeColor, type VaultConfig } from '../shared/types.ts';
import { VaultError, writeFileAtomic } from './vault.ts';

export const CONFIG_FILE = '.vellum.json';
// Pre-rename filename (when the app was "ttrpg-vault"). Read as a fallback so
// existing vaults keep their colors; the next write migrates to CONFIG_FILE.
const LEGACY_CONFIG_FILE = '.ttrpg-vault.json';

const emptyConfig = (): VaultConfig => ({ folderColors: {} });

/** Validate untrusted config data (API body or hand-edited file). */
export function parseConfig(data: unknown): VaultConfig {
  if (typeof data !== 'object' || data === null) {
    throw new VaultError(400, 'Config must be a JSON object.');
  }
  const folderColors: Record<string, NodeColor> = {};
  const raw = (data as Record<string, unknown>).folderColors ?? {};
  if (typeof raw !== 'object' || raw === null) {
    throw new VaultError(400, 'Config field "folderColors" must be an object.');
  }
  for (const [folder, color] of Object.entries(raw)) {
    if (typeof color !== 'string' || !(NODE_COLORS as readonly string[]).includes(color)) {
      throw new VaultError(
        400,
        `Unknown color "${String(color)}" for "${folder}" — use one of: ${NODE_COLORS.join(', ')}.`,
      );
    }
    folderColors[folder] = color as NodeColor;
  }
  return { folderColors };
}

export async function readConfig(vaultDir: string): Promise<VaultConfig> {
  let raw: string;
  try {
    raw = await fs.readFile(path.join(vaultDir, CONFIG_FILE), 'utf8');
  } catch {
    try {
      raw = await fs.readFile(path.join(vaultDir, LEGACY_CONFIG_FILE), 'utf8');
    } catch {
      return emptyConfig(); // no config yet — defaults apply
    }
  }
  try {
    return parseConfig(JSON.parse(raw));
  } catch (err) {
    // A hand-edited broken config must not brick the vault; warn and fall
    // back — the next color change rewrites the file cleanly.
    console.warn(`Ignoring invalid ${CONFIG_FILE}:`, err instanceof Error ? err.message : err);
    return emptyConfig();
  }
}

export async function writeConfig(vaultDir: string, config: VaultConfig): Promise<void> {
  await writeFileAtomic(path.join(vaultDir, CONFIG_FILE), JSON.stringify(config, null, 2) + '\n');
}
