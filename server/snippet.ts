/** The line containing `index`, trimmed to a readable length around it. Search results
 *  and backlinks show this instead of the whole note. */
export function snippetAround(content: string, index: number): string {
  const lineStart = content.lastIndexOf('\n', index) + 1;
  const lineEndRaw = content.indexOf('\n', index);
  const lineEnd = lineEndRaw === -1 ? content.length : lineEndRaw;
  const line = content.slice(lineStart, lineEnd).trim();
  if (line.length <= 140) return line;
  const offset = index - lineStart;
  const from = Math.max(0, offset - 60);
  const to = Math.min(line.length, offset + 80);
  return `${from > 0 ? '…' : ''}${line.slice(from, to).trim()}${to < line.length ? '…' : ''}`;
}
