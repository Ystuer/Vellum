import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import type { AiAction, AiStreamEvent } from '../../../shared/types';
import * as api from '../../lib/api';
import type { EditorHandle } from '../notes/MarkdownEditor';
import { MarkdownPreview, type WikilinkHandlers } from '../notes/MarkdownPreview';

export interface AssistantNote {
  name: string;
  /** Exactly what may be sent: secrets already removed in player view. */
  content: string;
}

interface AssistantPanelProps {
  /** The note to work on; null when no note is open. */
  note: AssistantNote | null;
  /** Why the assistant can't be used here (a secret note in player view). */
  blockedReason: string | null;
  /** The open editor; null in player view, where there is nothing to insert into. */
  editorRef: RefObject<EditorHandle | null>;
  canInsert: boolean;
  hasSelection: boolean;
  wikilinks: WikilinkHandlers;
}

type Run =
  | { kind: 'idle' }
  | { kind: 'running'; text: string }
  | { kind: 'done'; text: string; truncated: boolean }
  | { kind: 'error'; message: string };

type Range = { from: number; to: number; text: string };

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * The AI assistant tab of the right panel. Remount it (with a `key`) when the
 * note changes: an answer and its rewrite target belong to one note.
 */
export function AssistantPanel({
  note,
  blockedReason,
  editorRef,
  canInsert,
  hasSelection,
  wikilinks,
}: AssistantPanelProps) {
  const [run, setRun] = useState<Run>({ kind: 'idle' });
  const [instruction, setInstruction] = useState('');
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  // For a rewrite: the selected range when it was asked, replaced on Insert.
  const rewriteTargetRef = useRef<Range | null>(null);

  // Leaving the note or closing the panel cancels the request, which also
  // stops generation (and billing) on Anthropic's side.
  useEffect(() => () => abortRef.current?.abort(), []);

  if (note === null) {
    return <div className="empty-hint">Open a note to use the assistant.</div>;
  }
  if (blockedReason !== null) {
    return <div className="empty-hint">{blockedReason}</div>;
  }

  const running = run.kind === 'running';

  const handleEvent = (event: AiStreamEvent) => {
    if (event.type === 'text') {
      setRun((r) => (r.kind === 'running' ? { kind: 'running', text: r.text + event.text } : r));
    } else if (event.type === 'done') {
      setRun((r) => ({
        kind: 'done',
        text: r.kind === 'running' ? r.text : '',
        truncated: event.truncated,
      }));
    } else {
      // A failed answer may be incomplete or declined, so its text is dropped.
      setRun({ kind: 'error', message: event.message });
    }
  };

  const start = (action: AiAction, request?: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const selection = editorRef.current?.selection() ?? null;
    const selectedText = selection !== null && selection.text !== '' ? selection.text : undefined;
    rewriteTargetRef.current = action === 'rewrite' ? selection : null;
    setRun({ kind: 'running', text: '' });
    setCopied(false);

    api
      .runAi(
        {
          action,
          noteName: note.name,
          note: note.content,
          selection: action === 'summarize' ? undefined : selectedText,
          instruction: request,
        },
        (event) => {
          if (!controller.signal.aborted) handleEvent(event);
        },
        controller.signal,
      )
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setRun({ kind: 'error', message: errorText(err) });
      });
  };

  const stop = () => {
    abortRef.current?.abort();
    setRun({ kind: 'idle' });
  };

  const ask = (e?: FormEvent) => {
    e?.preventDefault();
    if (instruction.trim() !== '' && !running) start('ask', instruction.trim());
  };

  // Enter sends, Shift+Enter adds a line.
  const onAskKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) ask(e);
  };

  const insert = (text: string) => {
    const editor = editorRef.current;
    if (editor === null) return;
    const target = rewriteTargetRef.current;
    // Replace the rewritten text only if it is still there unchanged;
    // otherwise insert at the cursor (Ctrl+Z undoes either).
    if (target !== null && editor.slice(target.from, target.to) === target.text) {
      editor.replace(target.from, target.to, text);
    } else {
      const { from, to } = editor.selection();
      editor.replace(from, to, text);
    }
    setRun({ kind: 'idle' });
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch (err) {
      setRun({ kind: 'error', message: `Couldn’t copy to the clipboard: ${errorText(err)}` });
    }
  };

  return (
    <div className="assistant">
      <div className="assistant-actions">
        <button className="ghost-btn" disabled={running} onClick={() => start('summarize')}>
          Summarize this note
        </button>
        <button
          className="ghost-btn"
          disabled={running || !hasSelection}
          title={hasSelection ? undefined : 'Select text in the editor first'}
          onClick={() => start('rewrite')}
        >
          Rewrite selection more clearly
        </button>
      </div>

      <form className="assistant-ask" onSubmit={ask}>
        <textarea
          className="assistant-input"
          rows={3}
          placeholder={hasSelection ? 'Ask about the selected text…' : 'Ask about this note…'}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={onAskKeyDown}
        />
        <button className="primary-btn" type="submit" disabled={running || instruction.trim() === ''}>
          Ask
        </button>
      </form>

      {run.kind === 'running' && (
        <div className="assistant-answer">
          <div className="assistant-answer-head">
            <span className="pane-title">Writing…</span>
            <button className="ghost-btn" onClick={stop}>
              Stop
            </button>
          </div>
          {run.text !== '' && <MarkdownPreview markdown={run.text} wikilinks={wikilinks} />}
        </div>
      )}

      {run.kind === 'done' && (
        <div className="assistant-answer">
          <MarkdownPreview markdown={run.text} wikilinks={wikilinks} />
          {run.truncated && (
            <p className="assistant-note">The answer hit its length limit and is cut off.</p>
          )}
          <div className="assistant-answer-actions">
            {canInsert && (
              <button className="ghost-btn" onClick={() => insert(run.text)}>
                Insert
              </button>
            )}
            <button className="ghost-btn" onClick={() => void copy(run.text)}>
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button className="ghost-btn" onClick={() => setRun({ kind: 'idle' })}>
              Discard
            </button>
          </div>
        </div>
      )}

      {run.kind === 'error' && (
        <div className="assistant-error" role="status">
          <span>{run.message}</span>
          <button className="ghost-btn" onClick={() => setRun({ kind: 'idle' })}>
            Dismiss
          </button>
        </div>
      )}

      <p className="assistant-note">
        Each request sends this note, and any selected text, to Anthropic.
      </p>
    </div>
  );
}
