// Remark plugin: turn [[target]], [[target|label]], [[target#heading]] in text
// into link nodes with a wikilink: pseudo-protocol, and image embeds
// (![[file.png]]) into image nodes — both rendered by MarkdownPreview.

import { isImageFileName } from '../../shared/types';

// The minimal mdast shape this plugin touches — saves a types dependency.
export interface MdNode {
  type: string;
  value?: string;
  url?: string;
  alt?: string;
  children?: MdNode[];
}

export const WIKILINK_PROTOCOL = 'wikilink:';
export const ATTACHMENT_PROTOCOL = 'attachment:';

const WIKILINK = /(!?)\[\[([^[\]]+)\]\]/g;

/** Split a text value around its wikilinks; null when it has none. */
export function splitWikilinks(text: string): MdNode[] | null {
  const out: MdNode[] = [];
  let last = 0;
  for (const match of text.matchAll(WIKILINK)) {
    const [whole, bang, inner] = match;
    const index = match.index ?? 0;
    const tailStart = inner.search(/[#|]/);
    const target = (tailStart === -1 ? inner : inner.slice(0, tailStart)).trim();
    if (target === '') continue;
    // Only image embeds render; other ![[...]] embeds stay plain text.
    if (bang === '!' && !isImageFileName(target)) continue;
    const pipe = inner.indexOf('|');
    const label = pipe === -1 ? target : inner.slice(pipe + 1).trim() || target;

    if (index > last) out.push({ type: 'text', value: text.slice(last, index) });
    out.push(
      bang === '!'
        ? { type: 'image', url: ATTACHMENT_PROTOCOL + encodeURIComponent(target), alt: label }
        : {
            type: 'link',
            url: WIKILINK_PROTOCOL + encodeURIComponent(target),
            children: [{ type: 'text', value: label }],
          },
    );
    last = index + whole.length;
  }
  if (out.length === 0) return null;
  if (last < text.length) out.push({ type: 'text', value: text.slice(last) });
  return out;
}

function walk(node: MdNode) {
  if (node.type === 'link' || !node.children) return; // no links inside links
  for (const child of node.children) walk(child);
  node.children = node.children.flatMap((child) =>
    child.type === 'text' && typeof child.value === 'string'
      ? (splitWikilinks(child.value) ?? [child])
      : [child],
  );
}

export function remarkWikilinks() {
  return (tree: MdNode) => walk(tree);
}
