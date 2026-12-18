// App-wide AI settings, stored as a dot-file in the vaults root (beside
// .active-vault) rather than inside a vault: the choice belongs to the person
// using this computer, not to a vault that might be zipped and shared.

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { writeFileAtomic } from '../vault.ts';

export const AI_SETTINGS_FILE = '.ai-settings.json';

export interface AiSettings {
  /** Off until the user turns it on; nothing AI-related runs while off. */
  enabled: boolean;
}

const defaults = (): AiSettings => ({ enabled: false });

export async function readAiSettings(vaultsRoot: string): Promise<AiSettings> {
  let raw: string;
  try {
    raw = await fs.readFile(path.join(vaultsRoot, AI_SETTINGS_FILE), 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return defaults();
    throw err;
  }
  try {
    const data: unknown = JSON.parse(raw);
    const enabled = (data as Record<string, unknown> | null)?.enabled;
    if (typeof enabled !== 'boolean') throw new Error('"enabled" must be true or false');
    return { enabled };
  } catch (err) {
    // A broken file falls back to the safe side, AI off; turning it on again
    // rewrites the file cleanly.
    console.warn(`Ignoring invalid ${AI_SETTINGS_FILE}:`, err instanceof Error ? err.message : err);
    return defaults();
  }
}

export async function writeAiSettings(vaultsRoot: string, settings: AiSettings): Promise<void> {
  await writeFileAtomic(
    path.join(vaultsRoot, AI_SETTINGS_FILE),
    `${JSON.stringify(settings, null, 2)}\n`,
  );
}
