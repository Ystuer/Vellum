// Domain types shared by the client and the file server.
// Note paths are vault-relative, use forward slashes, and include the .md extension.

export interface VaultFolder {
  kind: 'folder';
  name: string;
  path: string;
  children: VaultNode[];
}

export interface VaultFile {
  kind: 'file';
  name: string; // basename without the .md extension
  path: string;
}

export type VaultNode = VaultFolder | VaultFile;

export interface VaultInfo {
  name: string;
  tree: VaultNode[];
}

export interface NoteContent {
  path: string;
  content: string;
  // mtime of the file when it was read; sent back on save for conflict detection
  mtimeMs: number;
}

export interface SaveResult {
  mtimeMs: number;
}

export interface Backlink {
  path: string;
  name: string;
  snippet: string;
}

export interface ApiErrorBody {
  error: string;
}
