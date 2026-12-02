// Pure helpers for the import/export screen — no I/O, no DOM. The component
// wires these to the file server and the browser download.

/** Zero-padded ordinal prefix wide enough for `count` items: 1/9 → "1", 1/10 → "01". */
function orderPrefix(index: number, count: number): string {
  const width = String(count).length;
  return String(index + 1).padStart(width, '0');
}

/** Base note name from a vault path: "01 Characters/Kaelith.md" → "Kaelith". */
export function noteBaseName(path: string): string {
  return (path.replace(/\.md$/i, '').split('/').pop() ?? path).trim();
}

/**
 * Flat, order-preserving file name for a note inside an export zip:
 * "03 Locations/Emerald Vale.md" at position 2 of 5 → "2-Emerald Vale.md".
 * Numbering keeps the chosen order even after the folder structure is dropped.
 */
export function zipMemberName(path: string, index: number, count: number): string {
  return `${orderPrefix(index, count)}-${noteBaseName(path)}.md`;
}

/**
 * A vault note path derived from an imported file name that doesn't collide
 * with anything in `taken`. On collision, append " (2)", " (3)", … before the
 * extension. The chosen path is added to `taken` so a batch import stays
 * internally unique too.
 */
export function uniqueNotePath(taken: Set<string>, fileName: string): string {
  const base = importedBaseName(fileName);
  let candidate = `${base}.md`;
  let n = 2;
  while (taken.has(candidate.toLowerCase())) {
    candidate = `${base} (${n}).md`;
    n += 1;
  }
  taken.add(candidate.toLowerCase());
  return candidate;
}

// Strip directory parts (zip entries may carry them), a leading order prefix
// left by a previous export, and the .md extension; drop characters the vault
// rejects in a segment so the server accepts the create.
function importedBaseName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? fileName;
  const withoutExt = base.replace(/\.(md|markdown|txt)$/i, '');
  const withoutOrder = withoutExt.replace(/^\d+[-_ ]/, '');
  const cleaned = withoutOrder.replace(/[<>:"|?*\\/]/g, '').replace(/\s+/g, ' ').trim();
  return cleaned === '' ? 'Imported note' : cleaned;
}
