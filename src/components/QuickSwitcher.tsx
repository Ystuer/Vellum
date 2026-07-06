import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { FlatNote } from '../vaultTree';
import { SearchIcon } from './icons';

interface QuickSwitcherProps {
  notes: FlatNote[];
  onSelect: (path: string) => void;
  onClose: () => void;
}

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

export function QuickSwitcher({ notes, onSelect, onClose }: QuickSwitcherProps) {
  const [query, setQuery] = useState('');
  const [highlighted, setHighlighted] = useState(0);
  const needle = query.trim().toLowerCase();
  const results = notes.filter((note) => note.name.toLowerCase().includes(needle));
  const highlightIndex = Math.min(highlighted, Math.max(results.length - 1, 0));

  const select = (path: string) => {
    onSelect(path);
    onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted(Math.min(highlightIndex + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted(Math.max(highlightIndex - 1, 0));
    } else if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault();
      select(results[highlightIndex].path);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="switcher" onClick={(e) => e.stopPropagation()}>
        <div className="switcher-head">
          <SearchIcon size={14} />
          <input
            className="switcher-input"
            placeholder="Jump to a note…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlighted(0);
            }}
            onKeyDown={onKeyDown}
            ref={(el) => el?.focus()}
          />
          <span className="switcher-esc">esc</span>
        </div>
        <div className="switcher-results">
          {results.map((note, i) => (
            <div
              key={note.path}
              className={i === highlightIndex ? 'switcher-row active' : 'switcher-row'}
              onClick={() => select(note.path)}
              onMouseMove={() => setHighlighted(i)}
            >
              <span className="dot" style={dotColor(note.color)} />
              <span className="name">{note.name}</span>
              <span className="folder">{note.folder}</span>
            </div>
          ))}
          {results.length === 0 && (
            <div className="switcher-empty">
              {notes.length === 0
                ? 'The vault is empty. Press Ctrl+N to create a note.'
                : `No notes match "${query.trim()}".`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
