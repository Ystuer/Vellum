import { useCallback, type RefObject } from 'react';
import * as api from '../../lib/api';
import {
  parseProperties,
  replaceFrontmatter,
  splitFrontmatter,
  type Properties,
} from '../../markdown/frontmatter';
import type { OpenNote } from '../../lib/useVault';
import { MarkdownEditor, type EditorHandle } from './MarkdownEditor';
import { MarkdownPreview, type WikilinkHandlers } from './MarkdownPreview';
import { PortraitSlot } from './PortraitSlot';
import { PropertyPanel } from './PropertyPanel';

interface NoteViewProps {
  note: OpenNote;
  onChange: (content: string) => void;
  wikilinks: WikilinkHandlers;
  /** Player view: reading pane only, ```secret blocks and secret notes hidden. */
  playerView: boolean;
  /** Lets the assistant panel read the selection and insert answers. */
  editorRef?: RefObject<EditorHandle | null>;
  onSelectionChange?: (hasSelection: boolean) => void;
}

/** Split pane: raw markdown on the left, properties + rendered preview right. */
export function NoteView({
  note,
  onChange,
  wikilinks,
  playerView,
  editorRef,
  onSelectionChange,
}: NoteViewProps) {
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
  // The preview renders only the body; the callbacks below re-split to shift
  // body-relative offsets back into full-content positions.
  const { raw, body } = splitFrontmatter(content);
  const props = raw === null ? null : parseProperties(raw);
  // A `portrait` property (even empty) shows the portrait box.
  const portrait = props !== null && 'portrait' in props ? String(props.portrait ?? '') : null;

  const spliceBody = useCallback(
    (from: number, to: number, replacement: string) => {
      const { bodyOffset: offset } = splitFrontmatter(content);
      onChange(content.slice(0, offset + from) + replacement + content.slice(offset + to));
    },
    [content, onChange],
  );

  const toggleTask = useCallback(
    (liStart: number) => {
      const { body: source, bodyOffset: offset } = splitFrontmatter(content);
      const lineEnd = source.indexOf('\n', liStart);
      const line = source.slice(liStart, lineEnd === -1 ? undefined : lineEnd);
      const marker = /\[( |x|X)\]/.exec(line);
      if (marker === null) return;
      const at = offset + liStart + marker.index + 1;
      const flipped = marker[1] === ' ' ? 'x' : ' ';
      onChange(content.slice(0, at) + flipped + content.slice(at + 1));
    },
    [content, onChange],
  );

  const commitProperties = useCallback(
    (data: Properties) => onChange(replaceFrontmatter(content, data)),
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

  // `secret: true` in the frontmatter hides the whole note from player view.
  if (playerView && props !== null && props.secret === true) {
    return (
      <div className="note-hidden">
        <p>This note is hidden in player view.</p>
        <p className="tree-empty-hint">Switch back to DM view (the eye icon) to see it.</p>
      </div>
    );
  }

  return (
    <div className="note-split">
      {!playerView && (
        <div className="note-pane">
          <MarkdownEditor
            key={note.path}
            value={note.content}
            onChange={onChange}
            onDropImages={onDropImages}
            handleRef={editorRef}
            onSelectionChange={onSelectionChange}
          />
        </div>
      )}
      <div className="note-pane preview-pane">
        {raw !== null && (
          <div className="props-wrap">
            <div className="props-flex">
              <PropertyPanel data={props} onCommit={commitProperties} />
              {portrait !== null && props !== null && (
                <PortraitSlot
                  fileName={portrait}
                  onChange={(fileName) => commitProperties({ ...props, portrait: fileName })}
                />
              )}
            </div>
          </div>
        )}
        {content.trim() === '' ? (
          <div className="preview-empty">The preview appears as you write.</div>
        ) : (
          <MarkdownPreview
            markdown={body}
            wikilinks={wikilinks}
            onEditSource={spliceBody}
            onToggleTask={toggleTask}
            hideSecrets={playerView}
          />
        )}
      </div>
    </div>
  );
}
