// Image attachments live in attachments/ inside the vault (portable,
// self-contained — PROJECT.md §3.5). Files get timestamp names; the
// client-supplied name is only used for its extension.

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { IMAGE_EXTENSIONS } from '../shared/types.ts';
import { isErrno, resolveVaultPath, VaultError } from './vault.ts';

export const ATTACHMENTS_DIR = 'attachments';

const CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
};

const MAX_BYTES = 25 * 1024 * 1024;

function extensionOf(name: string): string {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  if (!(IMAGE_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new VaultError(
      400,
      `"${name}" is not a supported image — use ${IMAGE_EXTENSIONS.join(', ')}.`,
    );
  }
  return ext;
}

const pad = (n: number) => String(n).padStart(2, '0');

function timestamp(): string {
  const d = new Date();
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

/** Store an uploaded image; returns the generated file name for ![[embeds]]. */
export async function saveAttachment(
  vaultDir: string,
  originalName: string,
  dataBase64: string,
): Promise<{ fileName: string }> {
  const ext = extensionOf(originalName);
  const data = Buffer.from(dataBase64, 'base64');
  if (data.length === 0) {
    throw new VaultError(400, 'The attachment is empty.');
  }
  if (data.length > MAX_BYTES) {
    throw new VaultError(413, 'Attachments are capped at 25 MB.');
  }

  await fs.mkdir(path.join(vaultDir, ATTACHMENTS_DIR), { recursive: true });
  const stamp = timestamp();
  // 'wx' never overwrites; bump a suffix on same-second collisions.
  for (let i = 0; ; i++) {
    const fileName = i === 0 ? `${stamp}.${ext}` : `${stamp}-${i}.${ext}`;
    try {
      await fs.writeFile(path.join(vaultDir, ATTACHMENTS_DIR, fileName), data, { flag: 'wx' });
      return { fileName };
    } catch (err) {
      if (!isErrno(err, 'EEXIST')) throw err;
    }
  }
}

export async function readAttachment(
  vaultDir: string,
  fileName: string,
): Promise<{ data: Buffer; contentType: string }> {
  if (fileName.includes('/')) {
    throw new VaultError(400, `Invalid attachment name "${fileName}".`);
  }
  const contentType = CONTENT_TYPES[extensionOf(fileName)];
  const file = resolveVaultPath(vaultDir, `${ATTACHMENTS_DIR}/${fileName}`);
  try {
    return { data: await fs.readFile(file), contentType };
  } catch (err) {
    if (isErrno(err, 'ENOENT')) {
      throw new VaultError(404, `Attachment "${fileName}" does not exist.`);
    }
    throw err;
  }
}
