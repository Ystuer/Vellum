import { useState } from 'react';
import { coinPurse, inventory, type InventoryRow } from '../../content/exampleSheetData';

type SortKey = keyof InventoryRow;

interface SortState {
  key: SortKey | null;
  dir: 1 | -1;
}

const columns: { key: SortKey; label: string }[] = [
  { key: 'item', label: 'Item' },
  { key: 'qty', label: 'Qty' },
  { key: 'weight', label: 'Weight' },
  { key: 'type', label: 'Type' },
];

export function Inventory() {
  const [sort, setSort] = useState<SortState>({ key: null, dir: 1 });

  const toggleSort = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key ? ((-s.dir) as 1 | -1) : 1 }));

  const rows = sort.key
    ? inventory.slice().sort((a, b) => {
        const va = a[sort.key!];
        const vb = b[sort.key!];
        const cmp =
          typeof va === 'number' && typeof vb === 'number'
            ? va - vb
            : String(va).localeCompare(String(vb));
        return cmp * sort.dir;
      })
    : inventory;

  const totalWeight = inventory.reduce((sum, row) => sum + row.weight, 0);

  return (
    <>
      <h2 className="section-title">Inventory</h2>
      <div className="panel">
        <div className="inv-head">
          {columns.map((col) => (
            <button
              key={col.key}
              className={sort.key === col.key ? 'inv-col-btn sorted' : 'inv-col-btn'}
              onClick={() => toggleSort(col.key)}
            >
              {col.label}
              <span className="inv-arrow">
                {sort.key === col.key ? (sort.dir === 1 ? '▲' : '▼') : ''}
              </span>
            </button>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.item} className="inv-row">
            <div className="inv-item">{row.item}</div>
            <div className="inv-num">{row.qty}</div>
            <div className="inv-num">{row.weight} lb</div>
            <div className="inv-type">{row.type}</div>
          </div>
        ))}
        <div className="inv-foot">
          <button className="inv-add">+ Add row</button>
          <span className="inv-totals">
            {coinPurse} — total {totalWeight.toFixed(1)} lb
          </span>
        </div>
      </div>
    </>
  );
}
