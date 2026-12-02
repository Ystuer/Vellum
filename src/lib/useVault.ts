// Vault state for the app: the tree, the open note, and save lifecycle
// (debounced autosave, manual save, conflict and error states).

import { useCallback, useEffect, useRef, useState } from 'react';
import type { VaultInfo } from '../../shared/types';
import * as api from './api';
import { ApiError } from './api';

const AUTOSAVE_DELAY_MS = 800;

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'conflict' | 'error';

export interface OpenNote {
  path: string;
  content: string;
  mtimeMs: number;
  saveState: SaveState;
  saveError?: string;
}

export function useVault() {
  const [vault, setVault] = useState<VaultInfo | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [open, setOpen] = useState<OpenNote | null>(null);

  // Mirror for async callbacks (save timers) that need the latest note.
  const openRef = useRef<OpenNote | null>(null);
  openRef.current = open;
  const timerRef = useRef<number | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      setVault(await api.fetchVault());
      setVaultError(null);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const doSave = useCallback(async (force = false) => {
    const note = openRef.current;
    if (!note) return;
    if (!force && note.saveState !== 'unsaved') return;
    setOpen((o) => (o && o.path === note.path ? { ...o, saveState: 'saving' } : o));
    try {
      // A forced save skips conflict detection — used to overwrite after a 409.
      const base = force ? undefined : note.mtimeMs;
      const { mtimeMs } = await api.saveNote(note.path, note.content, base);
      setOpen((o) =>
        o && o.path === note.path
          ? {
              ...o,
              mtimeMs,
              saveState: o.content === note.content ? 'saved' : 'unsaved',
              saveError: undefined,
            }
          : o,
      );
    } catch (err) {
      const isConflict = err instanceof ApiError && err.status === 409;
      setOpen((o) =>
        o && o.path === note.path
          ? {
              ...o,
              saveState: isConflict ? 'conflict' : 'error',
              saveError: err instanceof Error ? err.message : String(err),
            }
          : o,
      );
    }
  }, []);

  const scheduleSave = useCallback(() => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => void doSave(), AUTOSAVE_DELAY_MS);
  }, [doSave]);

  const flushSave = useCallback(async () => {
    window.clearTimeout(timerRef.current);
    await doSave();
  }, [doSave]);

  const edit = useCallback(
    (content: string) => {
      setOpen((o) => {
        if (!o) return o;
        // A conflicted note stays conflicted until reloaded or overwritten.
        if (o.saveState === 'conflict') return { ...o, content };
        return { ...o, content, saveState: 'unsaved' };
      });
      if (openRef.current?.saveState !== 'conflict') scheduleSave();
    },
    [scheduleSave],
  );

  const openNote = useCallback(
    async (path: string) => {
      if (openRef.current?.path === path) return;
      await flushSave();
      try {
        const note = await api.fetchNote(path);
        setOpen({ ...note, saveState: 'saved' });
      } catch (err) {
        setOpen({
          path,
          content: '',
          mtimeMs: 0,
          saveState: 'error',
          saveError: err instanceof Error ? err.message : String(err),
        });
        void refresh(); // the tree is probably stale (note changed on disk)
      }
    },
    [flushSave, refresh],
  );

  const reloadNote = useCallback(async () => {
    const note = openRef.current;
    if (!note) return;
    window.clearTimeout(timerRef.current);
    const fresh = await api.fetchNote(note.path);
    setOpen({ ...fresh, saveState: 'saved' });
  }, []);

  const closeNote = useCallback(async () => {
    await flushSave();
    setOpen(null);
  }, [flushSave]);

  const create = useCallback(
    async (path: string, content = '') => {
      await api.createNote(path, content);
      await refresh();
      await openNote(path);
    },
    [refresh, openNote],
  );

  const rename = useCallback(
    async (path: string, newPath: string) => {
      // Flush regardless of which note is renamed: the server rewrites
      // wikilinks across the vault, so unsaved local edits could be stale.
      await flushSave();
      await api.renameNote(path, newPath);
      await refresh();
      const current = openRef.current;
      if (current) {
        const openPath = current.path === path ? newPath : current.path;
        const note = await api.fetchNote(openPath);
        setOpen({ ...note, saveState: 'saved' });
      }
    },
    [flushSave, refresh],
  );

  const remove = useCallback(
    async (path: string) => {
      await api.deleteNote(path);
      if (openRef.current?.path === path) {
        window.clearTimeout(timerRef.current);
        setOpen(null);
      }
      await refresh();
    },
    [refresh],
  );

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      const note = openRef.current;
      if (note && note.saveState !== 'saved') e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  return {
    vault,
    vaultError,
    open,
    refresh,
    openNote,
    closeNote,
    edit,
    saveNow: flushSave,
    overwrite: () => void doSave(true),
    reloadNote,
    create,
    rename,
    remove,
  };
}
