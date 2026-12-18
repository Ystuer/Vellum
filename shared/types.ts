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

// AI assistant settings as the UI sees them. The API key itself never leaves
// the server: the UI only learns whether one is saved.
export interface AiSettingsInfo {
  enabled: boolean;
  /**
   * 'app': the desktop app stores a pasted key, encrypted.
   * 'environment': no key storage (`npm run dev`); the server uses
   * ANTHROPIC_API_KEY or an `ant auth login` sign-in from this computer.
   */
  keyStorage: 'app' | 'environment';
  hasSavedKey: boolean;
}

export interface AiCheckResult {
  /** Display name of the model the key can use, e.g. "Claude Opus 5.5". */
  model: string;
}

export const AI_ACTIONS = ['summarize', 'rewrite', 'ask'] as const;
export type AiAction = (typeof AI_ACTIONS)[number];

// POST /api/ai/run body.
export interface AiRunRequest {
  action: AiAction;
  /** Note name, shown to the model for context ("Photosynthesis"). */
  noteName: string;
  /** The note as the user sees it; in player view the UI leaves out secret blocks. */
  note: string;
  /** Selected text in the editor; required for 'rewrite'. */
  selection?: string;
  /** The user's own request; required for 'ask'. */
  instruction?: string;
}

// POST /api/ai/run answers with server-sent events, one of these per event:
// 'text' pieces to append, then exactly one 'done' or 'error' at the end.
export type AiStreamEvent =
  | { type: 'text'; text: string }
  | { type: 'done'; /** Cut off at the length limit. */ truncated: boolean }
  | { type: 'error'; message: string };
