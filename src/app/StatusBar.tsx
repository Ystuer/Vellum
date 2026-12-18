import { exampleBacklinks, exampleNotePath } from '../features/guide/exampleNote';
import type { OpenNote } from '../lib/useVault';

export type ViewKind = 'note' | 'demo' | 'guide' | 'graph' | 'export' | 'settings' | 'none';

interface StatusBarProps {
  kind: ViewKind;
  note: OpenNote | null; // set when kind is 'note'
  backlinksCount: number;
  onReload: () => void;
  onOverwrite: () => void;
}

export function StatusBar({ kind, note, backlinksCount, onReload, onOverwrite }: StatusBarProps) {
  if (kind === 'demo') {
    return (
      <div className="statusbar">
        <span>{exampleNotePath} · example, edits aren't saved</span>
        <span className="statusbar-spacer" />
        <span>{exampleBacklinks.length} backlinks</span>
      </div>
    );
  }

  if (kind === 'guide') {
    return (
      <div className="statusbar">
        <span>Guide · built-in reference</span>
        <span className="statusbar-spacer" />
      </div>
    );
  }

  if (kind === 'graph') {
    return (
      <div className="statusbar">
        <span>Graph · drag to arrange, scroll to zoom, click a note to open it</span>
        <span className="statusbar-spacer" />
      </div>
    );
  }

  if (kind === 'settings') {
    return (
      <div className="statusbar">
        <span>Settings · stored on this computer, not in your vaults</span>
        <span className="statusbar-spacer" />
      </div>
    );
  }

  if (kind === 'export') {
    return (
      <div className="statusbar">
        <span>Import &amp; export · arrange notes, then export as PDF or a zip</span>
        <span className="statusbar-spacer" />
      </div>
    );
  }

  if (kind === 'none' || note === null) {
    return (
      <div className="statusbar">
        <span>No note open</span>
        <span className="statusbar-spacer" />
      </div>
    );
  }

  return (
    <div className="statusbar">
      <span>{note.path}</span>
      <span className="statusbar-spacer" />
      <span>{backlinksCount === 1 ? '1 backlink' : `${backlinksCount} backlinks`}</span>
      {note.saveState === 'saved' && <span className="saved">saved</span>}
      {note.saveState === 'saving' && <span>saving…</span>}
      {note.saveState === 'unsaved' && <span>unsaved · Ctrl+S</span>}
      {note.saveState === 'error' && <span className="save-error">{note.saveError}</span>}
      {note.saveState === 'conflict' && (
        <>
          <span className="save-error">changed on disk</span>
          <button className="statusbar-action" onClick={onReload}>
            reload
          </button>
          <button className="statusbar-action" onClick={onOverwrite}>
            overwrite
          </button>
        </>
      )}
    </div>
  );
}
