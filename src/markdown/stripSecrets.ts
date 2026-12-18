// Remove ```secret blocks from a note before it leaves the app in player view.
// Parsed with the same remark plugins as the preview, so exactly the blocks the
// preview hides are removed — a hand-written regex would disagree on edge
// cases such as fences inside lists or quotes, or longer ```` fences.

import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { splitFrontmatter } from './frontmatter';

// The minimal mdast shape this helper reads — saves a types dependency.
interface MdNode {
  type: string;
  lang?: string | null;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: MdNode[];
}

const parser = unified().use(remarkParse).use(remarkGfm);

/** Source ranges of every secret fence, outermost only, in document order. */
function secretRanges(node: MdNode, ranges: Array<[number, number]>) {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (node.type === 'code' && node.lang === 'secret' && start !== undefined && end !== undefined) {
    ranges.push([start, end]);
    return;
  }
  for (const child of node.children ?? []) secretRanges(child, ranges);
}

/** The note with its secret blocks cut out; frontmatter is left untouched. */
export function stripSecrets(content: string): string {
  const { body, bodyOffset } = splitFrontmatter(content);
  const ranges: Array<[number, number]> = [];
  secretRanges(parser.parse(body) as MdNode, ranges);
  if (ranges.length === 0) return content;

  let result = content.slice(0, bodyOffset);
  let cursor = 0;
  for (const [start, end] of ranges) {
    result += body.slice(cursor, start);
    cursor = end;
  }
  return result + body.slice(cursor);
}
