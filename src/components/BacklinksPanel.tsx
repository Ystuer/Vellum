import type { CSSProperties } from 'react';
import { backlinks } from '../data';

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

interface BacklinksPanelProps {
  // The example character sheet still shows its mock backlinks; real notes get
  // an empty state until the wikilink index exists (PROJECT.md phase 1, step 2).
  mode: 'demo' | 'note' | 'idle';
}

export function BacklinksPanel({ mode }: BacklinksPanelProps) {
  if (mode !== 'demo') {
    return (
      <aside className="backlinks">
        <div className="pane-title">Linked mentions</div>
        <div className="empty-hint">
          {mode === 'note'
            ? 'No backlinks yet. Mentions appear here when other notes link to this one with [[wikilinks]].'
            : 'Open a note to see its linked mentions.'}
        </div>
      </aside>
    );
  }

  return (
    <aside className="backlinks">
      <div className="pane-title">Linked mentions · {backlinks.length}</div>
      <div className="backlink-list">
        {backlinks.map((link) => (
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
    </aside>
  );
}
