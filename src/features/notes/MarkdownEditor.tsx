import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { useEffect, useRef, type RefObject } from 'react';

/** What the assistant panel may do with the open editor. */
export interface EditorHandle {
  /** The main selection; `from === to` (and empty text) when nothing is selected. */
  selection: () => { from: number; to: number; text: string };
  /** The current text between two positions. */
  slice: (from: number, to: number) => string;
  /** Replace a range (undoable with Ctrl+Z) and put the cursor after it. */
  replace: (from: number, to: number, text: string) => void;
}

interface MarkdownEditorProps {
  value: string;
  onChange: (content: string) => void;
  /** Upload dropped images; resolves to markdown snippets to insert. */
  onDropImages: (files: File[]) => Promise<string[]>;
  /** Filled with an EditorHandle while the editor is mounted. */
  handleRef?: RefObject<EditorHandle | null>;
  /** Called when the selection goes from empty to non-empty or back. */
  onSelectionChange?: (hasSelection: boolean) => void;
}

// Markdown syntax gets CSS classes only; colors come from the design tokens
// (MarkdownEditor.css), so the editor follows theme switches.
const markdownHighlight = HighlightStyle.define([
  { tag: tags.heading, class: 'cm-md-heading' },
  { tag: tags.strong, class: 'cm-md-strong' },
  { tag: tags.emphasis, class: 'cm-md-emphasis' },
  { tag: tags.strikethrough, class: 'cm-md-strike' },
  { tag: tags.link, class: 'cm-md-link' },
  { tag: tags.url, class: 'cm-md-url' },
  { tag: tags.quote, class: 'cm-md-quote' },
  { tag: tags.monospace, class: 'cm-md-code' },
  { tag: tags.processingInstruction, class: 'cm-md-mark' },
]);

/**
 * CodeMirror wrapper. Remount with a `key` when switching notes — the initial
 * doc and undo history are per-instance; the `value` effect only handles
 * external content changes (e.g. reloading after a conflict).
 */
export function MarkdownEditor({
  value,
  onChange,
  onDropImages,
  handleRef,
  onSelectionChange,
}: MarkdownEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onDropImagesRef = useRef(onDropImages);
  onDropImagesRef.current = onDropImages;
  const valueRef = useRef(value);
  valueRef.current = value;
  const onSelectionChangeRef = useRef(onSelectionChange);
  onSelectionChangeRef.current = onSelectionChange;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const view = new EditorView({
      parent: host,
      doc: valueRef.current,
      extensions: [
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        markdown({ base: markdownLanguage }),
        syntaxHighlighting(markdownHighlight),
        EditorView.lineWrapping,
        placeholder('Start writing…'),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          if (update.selectionSet || update.docChanged) {
            onSelectionChangeRef.current?.(!update.state.selection.main.empty);
          }
        }),
        // Dropped images upload to attachments/ and insert ![[...]] embeds.
        EditorView.domEventHandlers({
          drop: (event, editorView) => {
            const files = [...(event.dataTransfer?.files ?? [])].filter((file) =>
              file.type.startsWith('image/'),
            );
            if (files.length === 0) return false;
            event.preventDefault();
            const pos =
              editorView.posAtCoords({ x: event.clientX, y: event.clientY }) ??
              editorView.state.selection.main.head;
            void onDropImagesRef.current(files).then((snippets) => {
              if (snippets.length > 0) {
                editorView.dispatch({ changes: { from: pos, insert: snippets.join('\n') + '\n' } });
              }
            });
            return true;
          },
        }),
      ],
    });
    viewRef.current = view;
    view.focus();
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  // The handle reads the live view, so it never goes stale between renders.
  useEffect(() => {
    if (handleRef === undefined) return;
    handleRef.current = {
      selection: () => {
        const view = viewRef.current;
        if (view === null) return { from: 0, to: 0, text: '' };
        const { from, to } = view.state.selection.main;
        return { from, to, text: view.state.sliceDoc(from, to) };
      },
      slice: (from, to) => viewRef.current?.state.sliceDoc(from, to) ?? '',
      replace: (from, to, text) => {
        const view = viewRef.current;
        if (view === null) return;
        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
          scrollIntoView: true,
        });
        view.focus();
      },
    };
    onSelectionChangeRef.current?.(false);
    return () => {
      handleRef.current = null;
      onSelectionChangeRef.current?.(false);
    };
  }, [handleRef]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
    }
  }, [value]);

  return <div className="md-editor" ref={hostRef} />;
}
