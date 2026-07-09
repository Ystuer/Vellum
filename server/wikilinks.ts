// Pure wikilink rewriting for note renames — no I/O here.
//
// Wikilinks resolve by note name (`[[Kaelith Vane]]`) or by vault path
// (`[[01 Characters/Kaelith Vane]]`), optionally with a heading anchor
// (#...) and/or an alias (|...), and `![[...]]` for embeds. Matching is
// case-insensitive because the vault sits on a case-insensitive filesystem.

const WIKILINK = /(!?)\[\[([^[\]]+)\]\]/g;

const stripExt = (path: string) => path.replace(/\.md$/, '');
const baseName = (path: string) => stripExt(path).split('/').pop() ?? '';
const sameTarget = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** True when `content` contains a wikilink resolving to `notePath`, and the
 *  index of the first such link (for snippet extraction). */
export function findFirstLinkTo(content: string, notePath: string): number | null {
  const name = baseName(notePath);
  const full = stripExt(notePath);
  for (const match of content.matchAll(WIKILINK)) {
    const inner = match[2];
    const tailStart = inner.search(/[#|]/);
    const target = (tailStart === -1 ? inner : inner.slice(0, tailStart)).trim();
    if (sameTarget(target, name) || sameTarget(target, full)) return match.index ?? null;
  }
  return null;
}

/** Targets of every non-embed wikilink in `content`, anchors/aliases stripped. */
export function extractLinkTargets(content: string): string[] {
  const targets: string[] = [];
  for (const match of content.matchAll(WIKILINK)) {
    if (match[1] === '!') continue; // embeds point at attachments, not notes
    const inner = match[2];
    const tailStart = inner.search(/[#|]/);
    const target = (tailStart === -1 ? inner : inner.slice(0, tailStart)).trim();
    if (target !== '') targets.push(target);
  }
  return targets;
}

/**
 * Update every wikilink in `content` that points at `oldPath` to point at
 * `newPath` instead. Name-style links stay name-style, path-style links stay
 * path-style; anchors and aliases are preserved. Returns the rewritten
 * content, or null when nothing referenced the renamed note.
 */
export function rewriteWikilinks(
  content: string,
  oldPath: string,
  newPath: string,
): string | null {
  const oldName = baseName(oldPath);
  const oldFull = stripExt(oldPath);
  const newName = baseName(newPath);
  const newFull = stripExt(newPath);

  let changed = false;
  const result = content.replace(WIKILINK, (match, bang: string, inner: string) => {
    // Split the link into target and the anchor/alias tail.
    const tailStart = inner.search(/[#|]/);
    const rawTarget = tailStart === -1 ? inner : inner.slice(0, tailStart);
    const tail = tailStart === -1 ? '' : inner.slice(tailStart);
    const target = rawTarget.trim();

    let newTarget: string;
    if (sameTarget(target, oldName)) newTarget = newName;
    else if (sameTarget(target, oldFull)) newTarget = newFull;
    else return match;

    if (newTarget === target) return match;
    changed = true;
    return `${bang}[[${newTarget}${tail}]]`;
  });
  return changed ? result : null;
}
