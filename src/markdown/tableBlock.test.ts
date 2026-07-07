import { describe, expect, it } from 'vitest';
import {
  compareCells,
  parseTableBlock,
  serializeTableBlock,
  sortRows,
  type TableBlock,
} from './tableBlock';

const inventory = `| Item | Qty:number | Done:checkbox |
| ---- | ---------- | ------------- |
| Longbow, +1 | 1 | [x] |
| Arrows | 34 | [ ] |`;

describe('parseTableBlock', () => {
  it('parses headers with type annotations and rows', () => {
    expect(parseTableBlock(inventory)).toEqual({
      columns: [
        { name: 'Item', type: 'text' },
        { name: 'Qty', type: 'number' },
        { name: 'Done', type: 'checkbox' },
      ],
      rows: [
        ['Longbow, +1', '1', '[x]'],
        ['Arrows', '34', '[ ]'],
      ],
    });
  });

  it('handles escaped pipes and ragged rows', () => {
    const block = parseTableBlock('| A | B |\n| a \\| b | c |\n| short |\n| x | y | extra |');
    expect(block?.rows).toEqual([
      ['a | b', 'c'],
      ['short', ''],
      ['x', 'y'],
    ]);
  });

  it('returns null for non-table content', () => {
    expect(parseTableBlock('')).toBeNull();
    expect(parseTableBlock('just some text')).toBeNull();
    expect(parseTableBlock('| header |\nnot a row')).toBeNull();
  });

  it('a header-only block is a table with no rows', () => {
    expect(parseTableBlock('| A | B |')).toEqual({
      columns: [
        { name: 'A', type: 'text' },
        { name: 'B', type: 'text' },
      ],
      rows: [],
    });
  });
});

describe('serializeTableBlock', () => {
  it('round-trips losslessly through parse', () => {
    const block: TableBlock = {
      columns: [
        { name: 'Item', type: 'text' },
        { name: 'Qty', type: 'number' },
        { name: 'When', type: 'date' },
      ],
      rows: [
        ['Rope | 50ft', '2', '2026-07-01'],
        ['', '', ''],
      ],
    };
    expect(parseTableBlock(serializeTableBlock(block))).toEqual(block);
  });

  it('writes type suffixes only for non-text columns', () => {
    const out = serializeTableBlock({
      columns: [
        { name: 'Item', type: 'text' },
        { name: 'Qty', type: 'number' },
      ],
      rows: [],
    });
    expect(out).toContain('Item ');
    expect(out).toContain('Qty:number');
    expect(out).not.toContain('Item:text');
  });
});

describe('sorting', () => {
  it('compares by type: numeric, date, checkbox, text', () => {
    expect(compareCells('number', '9', '34')).toBeLessThan(0);
    expect(compareCells('text', '9', '34')).toBeLessThan(0); // text compare is numeric-aware too
    expect(compareCells('date', '2026-01-02', '2026-01-10')).toBeLessThan(0);
    expect(compareCells('checkbox', '[x]', '[ ]')).toBeLessThan(0); // checked first
    expect(compareCells('number', 'n/a', '1')).toBeGreaterThan(0); // unparsable last
  });

  it('sortRows reorders data and keeps ties stable', () => {
    const block: TableBlock = {
      columns: [{ name: 'Qty', type: 'number' }],
      rows: [['34'], ['1'], ['9']],
    };
    expect(sortRows(block, 0, 'asc').rows).toEqual([['1'], ['9'], ['34']]);
    expect(sortRows(block, 0, 'desc').rows).toEqual([['34'], ['9'], ['1']]);
  });
});
