import type { CSSProperties, ReactNode } from 'react';
import { exampleBacklinks } from '../guide/exampleNote';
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
  // 'demo' shows mock cards for the example tab's study note.
  mode: 'demo' | 'note' | 'idle';
  backlinks: BacklinkItem[];
  onOpen: (path: string) => void;
  width: number;
  /** Collapsed to a thin strip, giving the space to the editor. */
  collapsed: boolean;
  onToggleCollapsed: () => void;
  /** The assistant tab's content; absent (AI off) shows linked mentions only. */
  assistant?: ReactNode;
  tab: 'mentions' | 'assistant';
  onSelectTab: (tab: 'mentions' | 'assistant') => void;
}

export function BacklinksPanel({
  mode,
  backlinks,
  onOpen,
  width,
  collapsed,
  onToggleCollapsed,
  assistant,
  tab,
  onSelectTab,
}: BacklinksPanelProps) {
  const count = mode === 'note' ? backlinks.length : mode === 'demo' ? exampleBacklinks.length : 0;

  if (collapsed) {
    return (
      <aside className="backlinks collapsed">
        <button
          className="icon-btn"
          title="Show side panel"
          aria-label="Show side panel"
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

  const mentionsTitle = `Linked mentions${count > 0 ? ` · ${count}` : ''}`;
  const showAssistant = assistant !== undefined && tab === 'assistant';

  return (
    <aside className="backlinks" style={{ width }}>
      <div className="backlinks-head">
        {assistant === undefined ? (
          <div className="pane-title">{mentionsTitle}</div>
        ) : (
          <div className="panel-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={!showAssistant}
              className={`pane-title panel-tab${showAssistant ? '' : ' active'}`}
              onClick={() => onSelectTab('mentions')}
            >
              {mentionsTitle}
            </button>
            <button
              role="tab"
              aria-selected={showAssistant}
              className={`pane-title panel-tab${showAssistant ? ' active' : ''}`}
              onClick={() => onSelectTab('assistant')}
            >
              Assistant
            </button>
          </div>
        )}
        <button
          className="icon-btn"
          title="Hide side panel"
          aria-label="Hide side panel"
          onClick={onToggleCollapsed}
        >
          <ChevronRightIcon />
        </button>
      </div>
      {/* Hidden rather than unmounted, so a streaming answer survives a tab switch. */}
      {assistant !== undefined && <div hidden={!showAssistant}>{assistant}</div>}
      {!showAssistant && panelBody(mode, backlinks, onOpen)}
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
        {exampleBacklinks.map((link) => (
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
        No unlinked mentions. Text matching "Photosynthesis" in other notes will appear here.
      </div>
    </>
  );
}
