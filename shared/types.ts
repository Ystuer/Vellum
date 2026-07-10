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

// Every vault in the managed root, and which one is active.
export interface VaultsInfo {
  vaults: string[];
  active: string;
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

export interface SearchResult {
  path: string;
  name: string;
  // Line around the first content match; empty when only the name matched.
  snippet: string;
}

export interface GraphNode {
  path: string;
  name: string;
}

// Source and target are note paths; only resolved links appear.
export interface GraphLink {
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

// The preset organization palette (PROJECT.md §7.4): each name maps to a
// dark/light pair in the design tokens.
export const NODE_COLORS = [
  'blue',
  'green',
  'amber',
  'violet',
  'rose',
  'red',
  'orange',
  'yellow',
  'lime',
  'teal',
  'cyan',
  'indigo',
  'magenta',
  'brown',
  'slate',
] as const;
export type NodeColor = (typeof NODE_COLORS)[number];

/** Per-vault settings, stored as .vellum.json inside the vault folder. */
export interface VaultConfig {
  // Keyed by top-level folder name; children inherit.
  folderColors: Record<string, NodeColor>;
}

export interface TagInfo {
  name: string;
  count: number; // number of notes carrying the tag
  notes: string[]; // vault paths
}

// Attachment types the vault accepts and can render inline.
export const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp'] as const;

export const isImageFileName = (name: string): boolean =>
  (IMAGE_EXTENSIONS as readonly string[]).includes(name.toLowerCase().split('.').pop() ?? '');

export interface ApiErrorBody {
  error: string;
}
