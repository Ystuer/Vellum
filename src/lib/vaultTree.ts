// Pure helpers for presenting the vault tree: color assignment and flattening.

import { NODE_COLORS, type NodeColor, type VaultNode } from '../../shared/types';

export type { NodeColor } from '../../shared/types';

export const topLevelColor = (index: number): NodeColor =>
  NODE_COLORS[index % NODE_COLORS.length];

/**
 * Effective color per top-level node name: the configured color when set,
 * otherwise a stable default from the palette by position.
 */
export function resolveFolderColors(
  tree: VaultNode[],
  configured: Record<string, NodeColor>,
): Record<string, NodeColor> {
  const colors: Record<string, NodeColor> = {};
  tree.forEach((node, i) => {
    colors[node.name] = configured[node.name] ?? topLevelColor(i);
  });
  return colors;
}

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

/** Normalize folder input to a vault folder path: trim, strip surrounding and
 *  doubled slashes, no extension. Returns '' for unusable input. */
export function toFolderPath(input: string): string {
  return input.trim().replace(/^\/+|\/+$/g, '').replace(/\/{2,}/g, '/');
}

export function flattenNotes(
  tree: VaultNode[],
  folderColors: Record<string, NodeColor>,
): FlatNote[] {
  const notes: FlatNote[] = [];
  const walk = (nodes: VaultNode[], folder: string, color: NodeColor) => {
    for (const node of nodes) {
      if (node.kind === 'folder') walk(node.children, node.path, color);
      else notes.push({ path: node.path, name: node.name, folder, color });
    }
  };
  tree.forEach((node, i) => {
    const color = folderColors[node.name] ?? topLevelColor(i);
    if (node.kind === 'folder') walk(node.children, node.path, color);
    else notes.push({ path: node.path, name: node.name, folder: '', color });
  });
  return notes;
}
