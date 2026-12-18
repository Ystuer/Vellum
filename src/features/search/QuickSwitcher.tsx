import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { TagInfo } from '../../../shared/types';
import { searchVault } from '../../lib/api';
import type { FlatNote } from '../../lib/vaultTree';
import { GlobeIcon, SearchIcon } from '../../ui/icons';
import { openWebSearch, WEB_SEARCH_PREFIX, webSearchTerm } from './webSearch';

interface QuickSwitcherProps {
  notes: FlatNote[];
  tags: TagInfo[];
  initialQuery: string;
  onSelect: (path: string) => void;
  onClose: () => void;
}

interface Row {
  path: string;
  name: string;
  folder: string;
  color: string;
  snippet?: string;
}

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

const SEARCH_DEBOUNCE_MS = 200;

export function QuickSwitcher({ notes, tags, initialQuery, onSelect, onClose }: QuickSwitcherProps) {
  const [query, setQuery] = useState(initialQuery);
  const [highlighted, setHighlighted] = useState(0);
  const [contentRows, setContentRows] = useState<Row[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();

  // A leading ? searches note contents (server-side); a leading # searches tags.
  const isFullText = needle.startsWith('?');
  const fullTextQuery = query.trim().slice(1).trim();

  useEffect(() => {
    if (!isFullText || fullTextQuery === '') {
      setContentRows([]);
      setSearchError(null);
      return;
    }
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const { results } = await searchVault(fullTextQuery);
        if (stale) return;
        const byPath = new Map(notes.map((note) => [note.path, note]));
        setContentRows(
          results.map((result) => {
            const note = byPath.get(result.path);
            return {
              path: result.path,
              name: result.name,
              folder: note?.folder ?? '',
              color: note?.color ?? 'blue',
              snippet: result.snippet,
            };
          }),
        );
        setSearchError(null);
      } catch (err) {
        if (stale) return;
        setContentRows([]);
        setSearchError(err instanceof Error ? err.message : 'Search failed.');
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [isFullText, fullTextQuery, notes]);

  let results: Row[];
  if (isFullText) {
    results = contentRows;
  } else if (needle.startsWith(WEB_SEARCH_PREFIX)) {
    results = [];
  } else if (needle.startsWith('#')) {
    const tagNeedle = needle.slice(1);
    const tagged = new Set(
      tags.filter((tag) => tag.name.startsWith(tagNeedle)).flatMap((tag) => tag.notes),
    );
    results = notes.filter((note) => tagged.has(note.path));
  } else {
    results = notes.filter((note) => note.name.toLowerCase().includes(needle));
  }
  // The web-search row, when offered, comes after the matching notes.
  const webTerm = webSearchTerm(query);
  const rowCount = results.length + (webTerm === null ? 0 : 1);
  const highlightIndex = Math.min(highlighted, Math.max(rowCount - 1, 0));

  const select = (path: string) => {
    onSelect(path);
    onClose();
  };

  const searchWeb = (term: string) => {
    openWebSearch(term);
    onClose();
  };

  const activate = (index: number) => {
    if (index < results.length) select(results[index].path);
    else if (webTerm !== null) searchWeb(webTerm);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted(Math.min(highlightIndex + 1, rowCount - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted(Math.max(highlightIndex - 1, 0));
    } else if (e.key === 'Enter' && rowCount > 0) {
      e.preventDefault();
      activate(highlightIndex);
    }
  };

  const emptyMessage = () => {
    if (searchError !== null) return searchError;
    if (needle.startsWith(WEB_SEARCH_PREFIX)) return 'Type after the ! to search the web with Google.';
    if (notes.length === 0) return 'The vault is empty. Press Ctrl+N to create a note.';
    if (isFullText) {
      return fullTextQuery === ''
        ? 'Type after the ? to search inside notes.'
        : `No notes contain "${fullTextQuery}".`;
    }
    return `No notes match "${query.trim()}".`;
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="switcher" onClick={(e) => e.stopPropagation()}>
        <div className="switcher-head">
          <SearchIcon size={14} />
          <input
            className="switcher-input"
            placeholder="Jump to a note… (# tags, ? note text, ! the web)"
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
              {note.snippet !== undefined && note.snippet !== '' && (
                <span className="switcher-snippet">{note.snippet}</span>
              )}
            </div>
          ))}
          {results.length === 0 && !(webTerm !== null && needle.startsWith(WEB_SEARCH_PREFIX)) && (
            <div className="switcher-empty">{emptyMessage()}</div>
          )}
          {webTerm !== null && (
            <div
              className={
                highlightIndex === results.length ? 'switcher-row web active' : 'switcher-row web'
              }
              onClick={() => searchWeb(webTerm)}
              onMouseMove={() => setHighlighted(results.length)}
            >
              <GlobeIcon />
              <span className="name">Search the web for “{webTerm}”</span>
              <span className="folder">
                {navigator.onLine ? 'Google' : 'You appear to be offline'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
