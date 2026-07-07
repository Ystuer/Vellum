// Pure tag extraction: #tags anywhere in note text, excluding code.

const TAG = /(^|[^\w#])#([A-Za-z][\w/-]*)/g;

/** Unique lowercased tags in a note, skipping fenced blocks and inline code. */
export function extractTags(content: string): string[] {
  const tags = new Set<string>();
  let inFence = false;
  for (const line of content.split('\n')) {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const withoutInlineCode = line.replace(/`[^`]*`/g, '');
    for (const match of withoutInlineCode.matchAll(TAG)) {
      tags.add(match[2].toLowerCase());
    }
  }
  return [...tags].sort();
}
