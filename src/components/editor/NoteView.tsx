import { useCallback } from 'react';
import * as api from '../../api';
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
  const onDropImages = useCallback(async (files: File[]) => {
    const snippets: string[] = [];
    for (const file of files) {
      try {
        const { fileName } = await api.uploadAttachment(file.name, await api.fileToBase64(file));
        snippets.push(`![[${fileName}]]`);
      } catch (err) {
        // Skip the failed file but keep the rest of the drop working.
        console.error(`upload of "${file.name}" failed`, err);
      }
    }
    return snippets;
  }, []);

  const { content } = note;
  const spliceSource = useCallback(
    (from: number, to: number, replacement: string) => {
      // The preview rendered exactly `content`, so the offsets line up.
      onChange(content.slice(0, from) + replacement + content.slice(to));
    },
    [content, onChange],
  );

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
        <MarkdownEditor
          key={note.path}
          value={note.content}
          onChange={onChange}
          onDropImages={onDropImages}
        />
      </div>
      <div className="note-pane preview-pane">
        {note.content.trim() === '' ? (
          <div className="preview-empty">The preview appears as you write.</div>
        ) : (
          <MarkdownPreview
            markdown={note.content}
            wikilinks={wikilinks}
            onEditSource={spliceSource}
          />
        )}
      </div>
    </div>
  );
}
