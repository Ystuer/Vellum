// Pure helpers for presenting the vault tree: color assignment and flattening.

import type { VaultNode } from '../shared/types';

// Until per-folder color config exists (PROJECT.md §3.4), each top-level
// folder gets a stable color from the preset palette; children inherit it.
export type NodeColor = 'blue' | 'green' | 'amber' | 'violet' | 'rose';

const palette: NodeColor[] = ['blue', 'green', 'amber', 'violet', 'rose'];

export const topLevelColor = (index: number): NodeColor => palette[index % palette.length];

export interface FlatNote {
  path: string;
  name: string;
  folder: string;
  color: NodeColor;
}

/**
 * Turn user input from the name dialogs into a vault note path:
 * trims whitespace and slashes, adds the .md extension. Returns '' for
 * unusable input; full validation happens on the server.
 */
export function toNotePath(input: string): string {
  const trimmed = input.trim().replace(/^\/+|\/+$/g, '');
  if (trimmed === '') return '';
  return trimmed.endsWith('.md') ? trimmed : `${trimmed}.md`;
}

export function flattenNotes(tree: VaultNode[]): FlatNote[] {
  const notes: FlatNote[] = [];
  const walk = (nodes: VaultNode[], folder: string, color: NodeColor) => {
    for (const node of nodes) {
      if (node.kind === 'folder') walk(node.children, node.path, color);
      else notes.push({ path: node.path, name: node.name, folder, color });
    }
  };
  tree.forEach((node, i) => {
    const color = topLevelColor(i);
    if (node.kind === 'folder') walk(node.children, node.path, color);
    else notes.push({ path: node.path, name: node.name, folder: '', color });
  });
  return notes;
}
