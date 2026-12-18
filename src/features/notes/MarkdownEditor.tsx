import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { useEffect, useRef } from 'react';

interface MarkdownEditorProps {
  value: string;
  onChange: (content: string) => void;
  /** Upload dropped images; resolves to markdown snippets to insert. */
  onDropImages: (files: File[]) => Promise<string[]>;
}

// Markdown syntax gets CSS classes only; colors come from the design tokens
// (src/styles/app.css), so the editor follows theme switches.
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
export function MarkdownEditor({ value, onChange, onDropImages }: MarkdownEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onDropImagesRef = useRef(onDropImages);
  onDropImagesRef.current = onDropImages;
  const valueRef = useRef(value);
  valueRef.current = value;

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
