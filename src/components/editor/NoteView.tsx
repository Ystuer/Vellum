import type { OpenNote } from '../../useVault';
import { MarkdownEditor } from './MarkdownEditor';
import { MarkdownPreview, type WikilinkHandlers } from './MarkdownPreview';

interface NoteViewProps {
  note: OpenNote;
  onChange: (content: string) => void;
  wikilinks: WikilinkHandlers;
}

/** Split pane: raw markdown on the left, rendered preview on the right. */
export function NoteView({ note, onChange, wikilinks }: NoteViewProps) {
  // Opening the note itself failed (deleted or renamed outside the app).
  if (note.saveState === 'error' && note.mtimeMs === 0) {
    return (
      <div className="note-error">
        <p>Couldn’t open this note.</p>
        <p className="tree-empty-hint">{note.saveError}</p>
      </div>
    );
  }

  return (
    <div className="note-split">
      <div className="note-pane">
        <MarkdownEditor key={note.path} value={note.content} onChange={onChange} />
      </div>
      <div className="note-pane preview-pane">
        {note.content.trim() === '' ? (
          <div className="preview-empty">The preview appears as you write.</div>
        ) : (
          <MarkdownPreview markdown={note.content} wikilinks={wikilinks} />
        )}
      </div>
    </div>
  );
}
