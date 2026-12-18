// Import & export screen. Pick notes, arrange the chosen ones in an order,
// then export the set as a single PDF (via the browser's print-to-PDF) or as a
// zip of numbered Markdown files. Import brings external .md files (or a
// previously exported zip) back into the vault. No server changes — this runs
// through the existing note endpoints; only the zip in/out is client-side.

import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { useEffect, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import * as api from '../../lib/api';
import { splitFrontmatter } from '../../markdown/frontmatter';
import { noteBaseName, uniqueNotePath, zipMemberName } from './importExport';
import type { FlatNote } from '../../lib/vaultTree';
import { MarkdownPreview, type WikilinkHandlers } from '../notes/MarkdownPreview';
import { CloseIcon } from '../../ui/icons';

interface ExportViewProps {
  notes: FlatNote[];
  wikilinks: WikilinkHandlers;
  onImported: () => void;
}

type Busy = 'pdf' | 'zip' | 'import' | null;
interface PrintNote {
  body: string;
}

const IMPORT_ACCEPT = '.md,.markdown,.txt,.zip';

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

export function ExportView({ notes, wikilinks, onImported }: ExportViewProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState<Busy>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [printDoc, setPrintDoc] = useState<PrintNote[] | null>(null);
  const dragFrom = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Notes that still exist and their display info, in the chosen order.
  const byPath = new Map(notes.map((note) => [note.path, note]));
  const chosen = selected.filter((path) => byPath.has(path));
  const chosenSet = new Set(chosen);

  const needle = filter.trim().toLowerCase();
  const available = notes.filter(
    (note) =>
      !chosenSet.has(note.path) &&
      (needle === '' ||
        note.name.toLowerCase().includes(needle) ||
        note.folder.toLowerCase().includes(needle)),
  );

  const add = (path: string) => {
    setStatus(null);
    setSelected((prev) => (prev.includes(path) ? prev : [...prev, path]));
  };
  const remove = (path: string) => setSelected((prev) => prev.filter((p) => p !== path));
  const addAll = () => setSelected(notes.map((note) => note.path));
  const clear = () => setSelected([]);

  const move = (index: number, to: number) => {
    setSelected((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const onDrop = (index: number) => {
    const from = dragFrom.current;
    dragFrom.current = null;
    if (from === null || from === index) return;
    setSelected((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(index, 0, item);
      return next;
    });
  };

  // Fetch every chosen note's content in the current order.
  const fetchChosen = async () => {
    const contents: { path: string; content: string }[] = [];
    for (const path of chosen) {
      contents.push({ path, content: (await api.fetchNote(path)).content });
    }
    return contents;
  };

  const exportPdf = async () => {
    setBusy('pdf');
    setError(null);
    setStatus(null);
    try {
      const contents = await fetchChosen();
      setPrintDoc(contents.map(({ content }) => ({ body: splitFrontmatter(content).body })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not prepare the PDF.');
      setBusy(null);
    }
  };

  // Print once the hidden document has rendered, then tear it down.
  useEffect(() => {
    if (printDoc === null) return;
    const frame = requestAnimationFrame(() => {
      window.print();
      setPrintDoc(null);
      setBusy(null);
      setStatus(`Sent ${printDoc.length} ${printDoc.length === 1 ? 'note' : 'notes'} to print.`);
    });
    return () => cancelAnimationFrame(frame);
  }, [printDoc]);

  const exportZip = async () => {
    setBusy('zip');
    setError(null);
    setStatus(null);
    try {
      const contents = await fetchChosen();
      const files: Record<string, Uint8Array> = {};
      contents.forEach(({ path, content }, i) => {
        files[zipMemberName(path, i, contents.length)] = strToU8(content);
      });
      downloadBlob(new Blob([zipSync(files)], { type: 'application/zip' }), 'vault-export.zip');
      setStatus(`Exported ${contents.length} ${contents.length === 1 ? 'note' : 'notes'} to a zip.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build the zip.');
    } finally {
      setBusy(null);
    }
  };

  const importFiles = async (fileList: FileList) => {
    setBusy('import');
    setError(null);
    setStatus(null);
    try {
      const incoming = await collectImportFiles(fileList);
      if (incoming.length === 0) {
        setError('No Markdown files found in the selection.');
        return;
      }
      const taken = new Set(notes.map((note) => note.path.toLowerCase()));
      let created = 0;
      const failures: string[] = [];
      for (const file of incoming) {
        const path = uniqueNotePath(taken, file.name);
        try {
          await api.createNote(path, file.content);
          created += 1;
        } catch (err) {
          failures.push(err instanceof Error ? err.message : file.name);
        }
      }
      onImported();
      setStatus(`Imported ${created} ${created === 1 ? 'note' : 'notes'}.`);
      if (failures.length > 0) setError(`${failures.length} file(s) failed: ${failures[0]}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <div className="export-view">
      <div className="export-head">
        <div>
          <h1 className="export-title">Import &amp; export</h1>
          <p className="export-sub">
            Pick notes, arrange them, and export the set as one PDF or a zip of Markdown files.
            Ordering here applies to the export only.
          </p>
        </div>
        <button
          className="ghost-btn"
          disabled={busy !== null}
          onClick={() => fileInput.current?.click()}
        >
          {busy === 'import' ? 'Importing…' : 'Import notes…'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept={IMPORT_ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) void importFiles(e.target.files);
          }}
        />
      </div>

      {(status !== null || error !== null) && (
        <div className={error !== null ? 'export-msg export-msg-error' : 'export-msg'}>
          {error ?? status}
        </div>
      )}

      <div className="export-cols">
        <section className="export-col">
          <div className="export-col-head">
            <span>All notes</span>
            <button className="link-btn" onClick={addAll} disabled={notes.length === 0}>
              Add all
            </button>
          </div>
          <input
            className="export-filter"
            placeholder="Filter notes…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <div className="export-list">
            {available.map((note) => (
              <button key={note.path} className="export-item" onClick={() => add(note.path)}>
                <span className="dot" style={dotColor(note.color)} />
                <span className="name">{note.name}</span>
                <span className="folder">{note.folder}</span>
              </button>
            ))}
            {available.length === 0 && (
              <div className="export-empty">
                {notes.length === 0
                  ? 'The vault has no notes yet.'
                  : needle !== ''
                    ? 'No notes match the filter.'
                    : 'Every note is already in the export.'}
              </div>
            )}
          </div>
        </section>

        <section className="export-col">
          <div className="export-col-head">
            <span>Export order · {chosen.length}</span>
            <button className="link-btn" onClick={clear} disabled={chosen.length === 0}>
              Clear
            </button>
          </div>
          <div className="export-list">
            {chosen.map((path, index) => (
              <div
                key={path}
                className="export-chosen"
                draggable
                onDragStart={() => (dragFrom.current = index)}
                onDragOver={(e: DragEvent) => e.preventDefault()}
                onDrop={() => onDrop(index)}
              >
                <span className="export-ord">{index + 1}</span>
                <span className="name">{noteBaseName(path)}</span>
                <div className="export-row-actions">
                  <button
                    className="mini-btn"
                    title="Move up"
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    ▲
                  </button>
                  <button
                    className="mini-btn"
                    title="Move down"
                    disabled={index === chosen.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    ▼
                  </button>
                  <button className="mini-btn" title="Remove" onClick={() => remove(path)}>
                    <CloseIcon />
                  </button>
                </div>
              </div>
            ))}
            {chosen.length === 0 && (
              <div className="export-empty">
                Add notes from the left, then drag or use the arrows to set their order.
              </div>
            )}
          </div>
          <div className="export-actions">
            <button
              className="primary-btn"
              disabled={chosen.length === 0 || busy !== null}
              onClick={() => void exportPdf()}
            >
              {busy === 'pdf' ? 'Preparing…' : 'Export as PDF'}
            </button>
            <button
              className="ghost-btn"
              disabled={chosen.length === 0 || busy !== null}
              onClick={() => void exportZip()}
            >
              {busy === 'zip' ? 'Zipping…' : 'Export as .md files (zip)'}
            </button>
          </div>
        </section>
      </div>

      {printDoc !== null && (
        <div className="print-root">
          {printDoc.map((note, i) => (
            <section className="print-note" key={i}>
              <MarkdownPreview markdown={note.body} wikilinks={wikilinks} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

interface ImportFile {
  name: string;
  content: string;
}

// Flatten the picked files into Markdown notes: plain .md/.txt read as text,
// .zip entries extracted (only their Markdown members).
async function collectImportFiles(fileList: FileList): Promise<ImportFile[]> {
  const out: ImportFile[] = [];
  for (const file of Array.from(fileList)) {
    if (/\.zip$/i.test(file.name)) {
      const entries = unzipSync(new Uint8Array(await file.arrayBuffer()));
      for (const [name, bytes] of Object.entries(entries)) {
        if (!name.endsWith('/') && /\.(md|markdown|txt)$/i.test(name)) {
          out.push({ name, content: strFromU8(bytes) });
        }
      }
    } else if (/\.(md|markdown|txt)$/i.test(file.name)) {
      out.push({ name: file.name, content: await file.text() });
    }
  }
  return out;
}
