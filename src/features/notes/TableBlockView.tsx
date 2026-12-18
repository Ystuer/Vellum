import { useState, type KeyboardEvent } from 'react';
import {
  COLUMN_TYPES,
  parseTableBlock,
  serializeTableBlock,
  sortRows,
  type ColumnType,
  type TableBlock,
} from '../../markdown/tableBlock';
import { CloseIcon, PlusIcon } from '../../ui/icons';

interface TableBlockViewProps {
  source: string;
  /** Replace the block's markdown; absent → read-only rendering (guide). */
  onCommit?: (serialized: string) => void;
}

const isChecked = (cell: string) => /\[x\]/i.test(cell);

// Commit text edits on blur; Enter just blurs (which commits).
const blurOnEnter = (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter') e.currentTarget.blur();
};

/** Editable grid for a ```table block. Every change serializes back to markdown. */
export function TableBlockView({ source, onCommit }: TableBlockViewProps) {
  const [sorted, setSorted] = useState<{ column: number; dir: 'asc' | 'desc' } | null>(null);
  const block = parseTableBlock(source);

  if (block === null) {
    return (
      <div className="etable-invalid">
        <pre>
          <code>{source}</code>
        </pre>
        <div className="etable-invalid-hint">
          This table block couldn’t be read — check the pipe rows in the editor.
        </div>
      </div>
    );
  }

  const commit = (next: TableBlock) => onCommit?.(serializeTableBlock(next));
  const readOnly = onCommit === undefined;

  const setCell = (r: number, c: number, value: string) => {
    if (block.rows[r]?.[c] === value) return;
    const rows = block.rows.map((row, i) =>
      i === r ? row.map((cell, j) => (j === c ? value : cell)) : row,
    );
    commit({ ...block, rows });
  };

  const setHeader = (c: number, name: string) => {
    if (block.columns[c]?.name === name) return;
    const columns = block.columns.map((col, i) => (i === c ? { ...col, name } : col));
    commit({ ...block, columns });
  };

  const setType = (c: number, type: ColumnType) => {
    const columns = block.columns.map((col, i) => (i === c ? { ...col, type } : col));
    commit({ ...block, columns });
  };

  const sortBy = (c: number) => {
    const dir = sorted?.column === c && sorted.dir === 'asc' ? 'desc' : 'asc';
    setSorted({ column: c, dir });
    commit(sortRows(block, c, dir));
  };

  const addRow = () => commit({ ...block, rows: [...block.rows, block.columns.map(() => '')] });

  const deleteRow = (r: number) =>
    commit({ ...block, rows: block.rows.filter((_, i) => i !== r) });

  const addColumn = () =>
    commit({
      columns: [...block.columns, { name: `Column ${block.columns.length + 1}`, type: 'text' }],
      rows: block.rows.map((row) => [...row, '']),
    });

  const deleteColumn = (c: number) => {
    if (block.columns.length === 1) return; // a table keeps at least one column
    commit({
      columns: block.columns.filter((_, i) => i !== c),
      rows: block.rows.map((row) => row.filter((_, i) => i !== c)),
    });
  };

  return (
    <div className="etable-wrap">
      <table className="etable">
        <thead>
          <tr>
            {block.columns.map((col, c) => (
              <th key={c}>
                <div className="etable-head">
                  {readOnly ? (
                    <span className="etable-head-name">{col.name}</span>
                  ) : (
                    <input
                      className="etable-head-input"
                      defaultValue={col.name}
                      key={`${c}:${col.name}`}
                      onBlur={(e) => setHeader(c, e.target.value.trim())}
                      onKeyDown={blurOnEnter}
                    />
                  )}
                  <button
                    className={sorted?.column === c ? 'etable-sort sorted' : 'etable-sort'}
                    title="Sort rows by this column"
                    disabled={readOnly}
                    onClick={() => sortBy(c)}
                  >
                    {sorted?.column === c && sorted.dir === 'desc' ? '▼' : '▲'}
                  </button>
                  {!readOnly && (
                    <>
                      <select
                        className="etable-type"
                        title="Column type"
                        value={col.type}
                        onChange={(e) => setType(c, e.target.value as ColumnType)}
                      >
                        {COLUMN_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      {block.columns.length > 1 && (
                        <button
                          className="etable-del"
                          title="Delete column"
                          onClick={() => deleteColumn(c)}
                        >
                          <CloseIcon size={9} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </th>
            ))}
            {!readOnly && (
              <th className="etable-rowctl">
                <button className="etable-del visible" title="Add column" onClick={addColumn}>
                  <PlusIcon size={11} />
                </button>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => {
                const type = block.columns[c]?.type ?? 'text';
                return (
                  <td key={c} className={type === 'number' ? 'etable-num' : undefined}>
                    {type === 'checkbox' ? (
                      <div className="etable-check">
                        <input
                          type="checkbox"
                          checked={isChecked(cell)}
                          disabled={readOnly}
                          onChange={(e) => setCell(r, c, e.target.checked ? '[x]' : '[ ]')}
                        />
                      </div>
                    ) : readOnly ? (
                      <span className="etable-cell-text">{cell}</span>
                    ) : (
                      <input
                        className="etable-cell"
                        defaultValue={cell}
                        key={`${r}:${c}:${cell}`}
                        onBlur={(e) => setCell(r, c, e.target.value.trim())}
                        onKeyDown={blurOnEnter}
                      />
                    )}
                  </td>
                );
              })}
              {!readOnly && (
                <td className="etable-rowctl">
                  <button className="etable-del" title="Delete row" onClick={() => deleteRow(r)}>
                    <CloseIcon size={9} />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!readOnly && (
        <div className="etable-foot">
          <button className="etable-add" onClick={addRow}>
            + Add row
          </button>
          <span className="etable-count">
            {block.rows.length} {block.rows.length === 1 ? 'row' : 'rows'}
          </span>
        </div>
      )}
    </div>
  );
}
