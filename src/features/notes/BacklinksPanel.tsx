import type { CSSProperties, ReactNode } from 'react';
import { backlinks as demoBacklinks } from '../character-sheet/exampleSheetData';
import type { NodeColor } from '../../lib/vaultTree';
import { ChevronLeftIcon, ChevronRightIcon } from '../../ui/icons';

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

export interface BacklinkItem {
  path: string;
  name: string;
  snippet: string;
  color: NodeColor;
}

interface BacklinksPanelProps {
  // 'demo' keeps the mock cards for the example character sheet.
  mode: 'demo' | 'note' | 'idle';
  backlinks: BacklinkItem[];
  onOpen: (path: string) => void;
  width: number;
  /** Collapsed to a thin strip, giving the space to the editor. */
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function BacklinksPanel({
  mode,
  backlinks,
  onOpen,
  width,
  collapsed,
  onToggleCollapsed,
}: BacklinksPanelProps) {
  const count = mode === 'note' ? backlinks.length : mode === 'demo' ? demoBacklinks.length : 0;

  if (collapsed) {
    return (
      <aside className="backlinks collapsed">
        <button
          className="icon-btn"
          title="Show linked mentions"
          aria-label="Show linked mentions"
          onClick={onToggleCollapsed}
        >
          <ChevronLeftIcon />
        </button>
        {count > 0 && (
          <span className="backlinks-rail-count" title={`${count} linked mentions`}>
            {count}
          </span>
        )}
      </aside>
    );
  }

  return (
    <aside className="backlinks" style={{ width }}>
      <div className="backlinks-head">
        <div className="pane-title">Linked mentions{count > 0 ? ` · ${count}` : ''}</div>
        <button
          className="icon-btn"
          title="Hide linked mentions"
          aria-label="Hide linked mentions"
          onClick={onToggleCollapsed}
        >
          <ChevronRightIcon />
        </button>
      </div>
      {panelBody(mode, backlinks, onOpen)}
    </aside>
  );
}

function panelBody(
  mode: BacklinksPanelProps['mode'],
  backlinks: BacklinkItem[],
  onOpen: (path: string) => void,
): ReactNode {
  if (mode === 'idle') {
    return <div className="empty-hint">Open a note to see its linked mentions.</div>;
  }

  if (mode === 'note') {
    if (backlinks.length === 0) {
      return (
        <div className="empty-hint">
          No backlinks yet. Mentions appear here when other notes link to this one with
          [[wikilinks]].
        </div>
      );
    }
    return (
      <div className="backlink-list">
        {backlinks.map((link) => (
          <button key={link.path} className="backlink-card" onClick={() => onOpen(link.path)}>
            <div className="backlink-title">
              <span className="dot" style={dotColor(link.color)} />
              {link.name}
            </div>
            <div className="backlink-snippet">{link.snippet}</div>
          </button>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="backlink-list">
        {demoBacklinks.map((link) => (
          <div key={link.note} className="backlink-card">
            <div className="backlink-title">
              <span className="dot" style={dotColor(link.color)} />
              {link.note}
            </div>
            <div className="backlink-snippet">{link.snippet}</div>
          </div>
        ))}
      </div>
      <div className="pane-title unlinked">Unlinked mentions</div>
      <div className="empty-hint">
        No unlinked mentions. Text matching "Kaelith Vane" in other notes will appear here.
      </div>
    </>
  );
}
