// Enhanced tables: a ```table fenced block holding a pipe table, so the raw
// file stays readable in any editor (PROJECT.md §3.6). Column types ride on
// the header as `Name:type`. Parse → edit as data → serialize must be
// lossless (cell whitespace is trimmed by design).

export const COLUMN_TYPES = ['text', 'number', 'date', 'checkbox'] as const;
export type ColumnType = (typeof COLUMN_TYPES)[number];

export interface TableColumn {
  name: string;
  type: ColumnType;
}

export interface TableBlock {
  columns: TableColumn[];
  rows: string[][]; // raw cell text; interpreted per column type
}

// A row of dashes/colons/pipes — the cosmetic separator under the header.
const isSeparator = (line: string) => /^[|\s:-]+$/.test(line) && line.includes('-');

function splitRow(line: string): string[] | null {
  if (!line.startsWith('|')) return null;
  const inner = line.slice(1, line.endsWith('|') ? -1 : undefined);
  const cells: string[] = [];
  let current = '';
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === '\\' && inner[i + 1] === '|') {
      current += '|';
      i++;
    } else if (ch === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseHeaderCell(cell: string): TableColumn {
  const match = /^(.*):(text|number|date|checkbox)$/.exec(cell);
  if (match) return { name: match[1].trim(), type: match[2] as ColumnType };
  return { name: cell, type: 'text' };
}

/** Parse the inside of a ```table fence; null when it isn't a valid table. */
export function parseTableBlock(source: string): TableBlock | null {
  const lines = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !isSeparator(line));
  if (lines.length === 0) return null;

  const headerCells = splitRow(lines[0]);
  if (headerCells === null || headerCells.length === 0) return null;
  const columns = headerCells.map(parseHeaderCell);

  const rows: string[][] = [];
  for (const line of lines.slice(1)) {
    const cells = splitRow(line);
    if (cells === null) return null;
    // Tolerate ragged rows: pad or truncate to the header width.
    while (cells.length < columns.length) cells.push('');
    rows.push(cells.slice(0, columns.length));
  }
  return { columns, rows };
}

const escapeCell = (cell: string) => cell.replaceAll('|', '\\|');

/** Serialize back to the pipe format, columns padded for readability. */
export function serializeTableBlock(block: TableBlock): string {
  const headerCells = block.columns.map((col) =>
    escapeCell(col.type === 'text' ? col.name : `${col.name}:${col.type}`),
  );
  const rowCells = block.rows.map((row) => row.map(escapeCell));

  const widths = headerCells.map((cell, i) =>
    Math.max(3, cell.length, ...rowCells.map((row) => row[i]?.length ?? 0)),
  );
  const pad = (cells: string[]) =>
    `| ${cells.map((cell, i) => cell.padEnd(widths[i])).join(' | ')} |`;

  return [
    pad(headerCells),
    `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`,
    ...rowCells.map(pad),
  ].join('\n');
}

const isChecked = (cell: string) => /\[x\]/i.test(cell);

/** Comparator for sorting rows by one column; blanks and unparsables last. */
export function compareCells(type: ColumnType, a: string, b: string): number {
  if (type === 'checkbox') return Number(isChecked(b)) - Number(isChecked(a));
  if (type === 'number' || type === 'date') {
    const parse = type === 'number' ? parseFloat : Date.parse;
    const [na, nb] = [parse(a), parse(b)];
    if (Number.isNaN(na) && Number.isNaN(nb)) return 0;
    if (Number.isNaN(na)) return 1;
    if (Number.isNaN(nb)) return -1;
    return na - nb;
  }
  if (a === '' && b === '') return 0;
  if (a === '') return 1;
  if (b === '') return -1;
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function sortRows(block: TableBlock, column: number, dir: 'asc' | 'desc'): TableBlock {
  const type = block.columns[column]?.type ?? 'text';
  const rows = block.rows
    .map((row, i) => ({ row, i })) // index tiebreak keeps the sort stable
    .sort((x, y) => {
      const cmp = compareCells(type, x.row[column] ?? '', y.row[column] ?? '');
      return (dir === 'asc' ? cmp : -cmp) || x.i - y.i;
    })
    .map(({ row }) => row);
  return { ...block, rows };
}
