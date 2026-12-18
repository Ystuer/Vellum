import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AiSettingsInfo, Backlink, TagInfo, VaultConfig } from '../../shared/types';
import * as api from '../lib/api';
import { AssistantPanel, type AssistantNote } from '../features/ai/AssistantPanel';
import { BacklinksPanel, type BacklinkItem } from '../features/notes/BacklinksPanel';
import { ExportView } from '../features/export/ExportView';
import { GraphView } from '../features/graph/GraphView';
import { GuideView } from '../features/guide/GuideView';
import { SettingsView } from '../features/settings/SettingsView';
import {
  ConfirmDeleteModal,
  FolderDeleteModal,
  FolderNameModal,
  NoteNameModal,
} from '../features/notes/NoteModals';
import { QuickSwitcher } from '../features/search/QuickSwitcher';
import { VaultNameModal } from '../features/vaults/VaultNameModal';
import { ResizeGutter } from './ResizeGutter';
import { Sidebar } from './Sidebar';
import { StatusBar, type ViewKind } from './StatusBar';
import { TabBar, type TabDesc } from './TabBar';
import type { EditorHandle } from '../features/notes/MarkdownEditor';
import { NoteView } from '../features/notes/NoteView';
import { exampleNoteContent, exampleNotePath } from '../features/guide/exampleNote';
import { applyTemplate, builtinTemplates } from '../features/templates/templates';
import { parseProperties, splitFrontmatter } from '../markdown/frontmatter';
import { stripSecrets } from '../markdown/stripSecrets';
import { useTheme } from '../lib/theme';
import { useVault, type OpenNote } from '../lib/useVault';
import { flattenNotes, resolveFolderColors, toNotePath, type NodeColor } from '../lib/vaultTree';

// Tabs are lightweight references; only the active note is held in memory
// (useVault flushes and reloads when the active tab changes).
type TabItem =
  | { kind: 'demo' }
  | { kind: 'guide' }
  | { kind: 'graph' }
  | { kind: 'export' }
  | { kind: 'settings' }
  | { kind: 'note'; path: string };

const tabId = (tab: TabItem) => (tab.kind === 'note' ? `note:${tab.path}` : tab.kind);

type Modal =
  | { kind: 'create'; initialValue?: string }
  | { kind: 'rename'; path: string }
  | { kind: 'delete'; path: string }
  | { kind: 'new-folder'; parent: string }
  | { kind: 'delete-folder'; path: string }
  | { kind: 'new-vault' }
  | null;

// Player view survives reloads — a DM mid-session shouldn't leak secrets
// because the browser refreshed.
const PLAYER_VIEW_KEY = 'vellum.playerView';
const BACKLINKS_COLLAPSED_KEY = 'vellum.backlinksCollapsed';
const SIDE_PANEL_TAB_KEY = 'vellum.sidePanelTab';

// Resizable columns. Widths persist so the layout is remembered per browser.
const SIDEBAR_WIDTH_KEY = 'vellum.sidebarWidth';
const BACKLINKS_WIDTH_KEY = 'vellum.backlinksWidth';
const SIDEBAR_MIN = 180;
const SIDEBAR_MAX = 480;
const BACKLINKS_MIN = 200;
const BACKLINKS_MAX = 520;

const readPanelWidth = (key: string, fallback: number, min: number, max: number): number => {
  const raw = Number(localStorage.getItem(key));
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  return Math.min(max, Math.max(min, raw));
};

const persistPanelWidth = (key: string, width: number) => {
  localStorage.setItem(key, String(Math.round(width)));
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const vault = useVault();
  // null = closed; otherwise the switcher's starting query ('' or '#tag').
  const [switcherQuery, setSwitcherQuery] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  // Transient notice for actions with no modal of their own (e.g. drag-move).
  const [toast, setToast] = useState<string | null>(null);
  const [tabs, setTabs] = useState<TabItem[]>([{ kind: 'demo' }]);
  const [activeId, setActiveId] = useState<string | null>('demo');
  // The example tab edits a scratch copy in memory; it reaches the vault only
  // through "Add editable example note".
  const [exampleDraft, setExampleDraft] = useState(exampleNoteContent);
  const [playerView, setPlayerView] = useState(
    () => localStorage.getItem(PLAYER_VIEW_KEY) === '1',
  );
  const [sidebarWidth, setSidebarWidth] = useState(() =>
    readPanelWidth(SIDEBAR_WIDTH_KEY, 248, SIDEBAR_MIN, SIDEBAR_MAX),
  );
  const [backlinksWidth, setBacklinksWidth] = useState(() =>
    readPanelWidth(BACKLINKS_WIDTH_KEY, 264, BACKLINKS_MIN, BACKLINKS_MAX),
  );
  const [backlinksCollapsed, setBacklinksCollapsed] = useState(
    () => localStorage.getItem(BACKLINKS_COLLAPSED_KEY) === '1',
  );
  const [sidePanelTab, setSidePanelTab] = useState<'mentions' | 'assistant'>(() =>
    localStorage.getItem(SIDE_PANEL_TAB_KEY) === 'assistant' ? 'assistant' : 'mentions',
  );
  // The assistant tab exists only while the user has turned AI on in Settings.
  const [aiEnabled, setAiEnabled] = useState(false);
  // The open editor, for the assistant to read the selection and insert answers.
  const editorRef = useRef<EditorHandle | null>(null);
  const [hasSelection, setHasSelection] = useState(false);

  const togglePlayerView = useCallback(() => {
    setPlayerView((current) => {
      const next = !current;
      localStorage.setItem(PLAYER_VIEW_KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  const selectSidePanelTab = useCallback((tab: 'mentions' | 'assistant') => {
    setSidePanelTab(tab);
    localStorage.setItem(SIDE_PANEL_TAB_KEY, tab);
  }, []);

  const onAiSettingsChange = useCallback((info: AiSettingsInfo) => {
    setAiEnabled(info.enabled);
  }, []);

  useEffect(() => {
    api.fetchAiSettings().then(onAiSettingsChange, (err: unknown) => {
      // The assistant simply stays hidden; Settings shows the same error.
      console.error('AI settings fetch failed', err);
    });
  }, [onAiSettingsChange]);

  const toggleBacklinksCollapsed = useCallback(() => {
    setBacklinksCollapsed((current) => {
      const next = !current;
      localStorage.setItem(BACKLINKS_COLLAPSED_KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  const { openNote, closeNote, saveNow } = vault;

  // Vault config (folder colors) — loaded once, saved optimistically.
  const [config, setConfig] = useState<VaultConfig>({ folderColors: {} });
  useEffect(() => {
    api.fetchConfig().then(setConfig).catch((err: unknown) => {
      console.error('config fetch failed', err);
    });
  }, []);

  const folderColors = useMemo(
    () => resolveFolderColors(vault.vault?.tree ?? [], config.folderColors),
    [vault.vault, config.folderColors],
  );

  const setFolderColor = useCallback(
    (folder: string, color: NodeColor) => {
      const previous = config;
      const next: VaultConfig = {
        folderColors: { ...config.folderColors, [folder]: color },
      };
      setConfig(next);
      api.saveConfig(next).catch((err: unknown) => {
        console.error('config save failed', err);
        setConfig(previous);
      });
    },
    [config],
  );

  // Tag index — refreshed when the tree changes or the open note is saved.
  const [tags, setTags] = useState<TagInfo[]>([]);
  const openMtime = vault.open?.mtimeMs ?? 0;
  useEffect(() => {
    let cancelled = false;
    api
      .fetchTags()
      .then(({ tags: found }) => {
        if (!cancelled) setTags(found);
      })
      .catch((err: unknown) => {
        console.error('tags fetch failed', err);
      });
    return () => {
      cancelled = true;
    };
  }, [vault.vault, openMtime]);

  const notes = useMemo(
    () => (vault.vault ? flattenNotes(vault.vault.tree, folderColors) : []),
    [vault.vault, folderColors],
  );

  const activeTab = tabs.find((tab) => tabId(tab) === activeId) ?? null;

  const activateTab = useCallback(
    (tab: TabItem) => {
      setActiveId(tabId(tab));
      if (tab.kind === 'note') void openNote(tab.path);
      else void closeNote();
    },
    [openNote, closeNote],
  );

  const openNoteTab = useCallback(
    (path: string) => {
      setTabs((prev) =>
        prev.some((tab) => tab.kind === 'note' && tab.path === path)
          ? prev
          : [...prev, { kind: 'note', path }],
      );
      activateTab({ kind: 'note', path });
    },
    [activateTab],
  );

  const openAuxTab = useCallback(
    (kind: 'demo' | 'guide' | 'graph' | 'export' | 'settings') => {
      setTabs((prev) => (prev.some((tab) => tab.kind === kind) ? prev : [...prev, { kind }]));
      activateTab({ kind });
    },
    [activateTab],
  );

  // Ctrl+D: today's session note — created from the session template on
  // first use, opened directly afterwards (PROJECT.md §8).
  const vaultCreate = vault.create;
  const openTodaysSession = useCallback(async () => {
    const date = new Date().toISOString().slice(0, 10);
    const name = `Session ${date}`;
    const path = `Sessions/${name}.md`;
    const template = builtinTemplates.find((t) => t.id === 'session')?.content ?? '';
    try {
      await vaultCreate(path, applyTemplate(template, name));
    } catch {
      // Already exists (409) or the server is down — opening the tab shows
      // the existing note or surfaces the error in the note view.
    }
    openNoteTab(path);
  }, [vaultCreate, openNoteTab]);

  const closeTab = useCallback(
    (id: string) => {
      const index = tabs.findIndex((tab) => tabId(tab) === id);
      if (index === -1) return;
      const next = tabs.filter((_, i) => i !== index);
      setTabs(next);
      if (activeId !== id) return;
      const neighbor = next[Math.min(index, next.length - 1)];
      if (neighbor) activateTab(neighbor);
      else {
        setActiveId(null);
        void closeNote();
      }
    },
    [tabs, activeId, activateTab, closeNote],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSwitcherQuery('?');
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setSwitcherQuery('');
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setModal({ kind: 'create' });
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveNow();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        void openTodaysSession();
      } else if (e.key === 'Escape') {
        setSwitcherQuery(null);
        setModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saveNow, openTodaysSession]);

  const tabDescs: TabDesc[] = tabs.map((tab) => {
    if (tab.kind === 'demo') return { id: 'demo', name: 'Photosynthesis', color: 'green', badge: 'example' };
    if (tab.kind === 'guide') return { id: 'guide', name: 'Guide' };
    if (tab.kind === 'graph') return { id: 'graph', name: 'Graph' };
    if (tab.kind === 'export') return { id: 'export', name: 'Import & export' };
    if (tab.kind === 'settings') return { id: 'settings', name: 'Settings' };
    const meta = notes.find((note) => note.path === tab.path);
    return {
      id: tabId(tab),
      name: meta?.name ?? tab.path.replace(/\.md$/, '').split('/').pop() ?? tab.path,
      color: meta?.color ?? 'blue',
    };
  });

  const viewKind: ViewKind = activeTab?.kind === 'note' ? 'note' : (activeTab?.kind ?? 'none');

  const renameNote = async (path: string, newPath: string) => {
    await vault.rename(path, newPath);
    setTabs((prev) =>
      prev.map((tab) => (tab.kind === 'note' && tab.path === path ? { kind: 'note', path: newPath } : tab)),
    );
    setActiveId((id) => (id === `note:${path}` ? `note:${newPath}` : id));
  };

  const deleteNote = async (path: string) => {
    await vault.remove(path);
    closeTab(`note:${path}`);
  };

  const createFolder = async (path: string) => {
    await api.createFolder(path);
    await vault.refresh();
  };

  const deleteFolder = async (path: string) => {
    await api.deleteFolder(path);
    await vault.refresh();
  };

  // Switching vaults changes every per-vault surface (tree, tabs, tags, graph,
  // backlinks), so after the server flips the active vault we reload rather than
  // try to reconcile all of it. Flush the open note first so no edits are lost.
  const switchVault = async (name: string) => {
    try {
      await saveNow();
      await api.setActiveVault(name);
      window.location.reload();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not switch vault.');
    }
  };

  // Errors here propagate to the dialog's inline message (create can 409).
  // Flush to the current vault first — the reload would otherwise prompt about
  // unsaved edits, and the flush must happen before the active vault flips.
  const createAndSwitchVault = async (name: string) => {
    await saveNow();
    await api.createVault(name);
    await api.setActiveVault(name);
    window.location.reload();
  };

  // Drag-and-drop move: refile a note into `destFolder` ('' = vault root),
  // keeping its name. Reuses rename, so wikilinks and the open tab follow.
  const moveNote = async (notePath: string, destFolder: string) => {
    const base = notePath.split('/').pop() ?? notePath;
    const newPath = destFolder === '' ? base : `${destFolder}/${base}`;
    if (newPath === notePath) return;
    try {
      await renameNote(notePath, newPath);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not move the note.');
    }
  };

  // Wikilink navigation: resolve by note name or vault path (case-insensitive,
  // matching the server's rename semantics); clicking a broken link creates it.
  const resolveWikilink = useCallback(
    (target: string) => {
      const lower = target.toLowerCase();
      const match = notes.find(
        (note) => note.name.toLowerCase() === lower || note.path.toLowerCase() === `${lower}.md`,
      );
      return match?.path ?? null;
    },
    [notes],
  );

  const { create } = vault;
  const onWikilinkClick = useCallback(
    (target: string) => {
      const existing = resolveWikilink(target);
      if (existing !== null) {
        openNoteTab(existing);
        return;
      }
      void (async () => {
        const path = toNotePath(target);
        if (path === '') return;
        try {
          await create(path, '');
          openNoteTab(path);
        } catch {
          // Invalid name or server refusal — the create dialog shows the error.
          setModal({ kind: 'create', initialValue: target });
        }
      })();
    },
    [resolveWikilink, openNoteTab, create],
  );

  const wikilinks = useMemo(
    () => ({ resolveWikilink, onWikilinkClick }),
    [resolveWikilink, onWikilinkClick],
  );

  // Auto-dismiss the transient notice.
  useEffect(() => {
    if (toast === null) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Backlinks for the open note; refetched when the note or the tree changes.
  const [backlinks, setBacklinks] = useState<Backlink[]>([]);
  const openPath = vault.open?.path ?? null;
  useEffect(() => {
    if (openPath === null) {
      setBacklinks([]);
      return;
    }
    let cancelled = false;
    api
      .fetchBacklinks(openPath)
      .then(({ backlinks: found }) => {
        if (!cancelled) setBacklinks(found);
      })
      .catch((err: unknown) => {
        // Non-critical decoration; log and show none rather than block the note.
        console.error('backlinks fetch failed', err);
        if (!cancelled) setBacklinks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [openPath, vault.vault]);

  const backlinkItems: BacklinkItem[] = useMemo(
    () =>
      backlinks.map((link) => ({
        ...link,
        color: notes.find((note) => note.path === link.path)?.color ?? 'blue',
      })),
    [backlinks, notes],
  );

  // Built-in templates plus any notes filed under templates/ in the vault.
  const templateOptions = useMemo(
    () => [
      ...builtinTemplates.map(({ id, name }) => ({ id, name })),
      ...notes
        .filter((note) => note.path.toLowerCase().startsWith('templates/'))
        .map((note) => ({ id: `vault:${note.path}`, name: note.name })),
    ],
    [notes],
  );

  const resolveTemplate = async (templateId: string): Promise<string> => {
    if (templateId.startsWith('vault:')) {
      return (await api.fetchNote(templateId.slice('vault:'.length))).content;
    }
    return builtinTemplates.find((template) => template.id === templateId)?.content ?? '';
  };

  const exampleExists = notes.some((note) => note.path === exampleNotePath);
  const addExampleNote = useCallback(async () => {
    if (!exampleExists) {
      try {
        await create(exampleNotePath, exampleDraft);
      } catch {
        // Created moments ago elsewhere (409) or the server is down — opening
        // the tab shows the existing note or surfaces the error in the note view.
      }
    }
    openNoteTab(exampleNotePath);
  }, [exampleExists, exampleDraft, create, openNoteTab]);
  const exampleNote: OpenNote = useMemo(
    () => ({ path: exampleNotePath, content: exampleDraft, mtimeMs: 0, saveState: 'saved' }),
    [exampleDraft],
  );

  // What the assistant works on: the open note or the example draft. In
  // player view secret blocks are cut out first, and secret notes are off limits.
  const assistantSource =
    activeTab?.kind === 'note' && vault.open?.path === activeTab.path
      ? { path: vault.open.path, content: vault.open.content }
      : activeTab?.kind === 'demo'
        ? { path: exampleNotePath, content: exampleDraft }
        : null;
  const assistantPath = assistantSource?.path ?? null;
  const assistantContent = assistantSource?.content ?? '';
  const assistantNote: AssistantNote | null = useMemo(() => {
    if (assistantPath === null) return null;
    return {
      name: assistantPath.replace(/\.md$/, '').split('/').pop() ?? assistantPath,
      content: playerView ? stripSecrets(assistantContent) : assistantContent,
    };
  }, [assistantPath, assistantContent, playerView]);
  const assistantBlocked = useMemo(() => {
    if (!playerView) return null;
    const { raw } = splitFrontmatter(assistantContent);
    const props = raw === null ? null : parseProperties(raw);
    return props !== null && props.secret === true
      ? 'This note is hidden in player view, so the assistant can’t use it.'
      : null;
  }, [assistantContent, playerView]);

  return (
    <div className="app">
      <div className="app-main">
        <Sidebar
          vaultName={vault.vault?.name ?? 'Vault'}
          width={sidebarWidth}
          tree={vault.vault?.tree ?? []}
          loading={vault.vault === null && vault.vaultError === null}
          loadError={vault.vaultError}
          activePath={activeTab?.kind === 'note' ? activeTab.path : null}
          folderColors={folderColors}
          tags={tags}
          onOpenNote={openNoteTab}
          onSwitchVault={(name) => void switchVault(name)}
          onNewVault={() => setModal({ kind: 'new-vault' })}
          onOpenSwitcher={() => setSwitcherQuery('')}
          onNewNote={() => setModal({ kind: 'create' })}
          onNewNoteInFolder={(parent) => setModal({ kind: 'create', initialValue: `${parent}/` })}
          onNewFolder={(parent) => setModal({ kind: 'new-folder', parent })}
          onOpenGuide={() => openAuxTab('guide')}
          onOpenGraph={() => openAuxTab('graph')}
          onOpenExport={() => openAuxTab('export')}
          onOpenSettings={() => openAuxTab('settings')}
          onAddExample={() => void addExampleNote()}
          onRenameNote={(path) => setModal({ kind: 'rename', path })}
          onDeleteNote={(path) => setModal({ kind: 'delete', path })}
          onDeleteFolder={(path) => setModal({ kind: 'delete-folder', path })}
          onSetFolderColor={setFolderColor}
          onMoveNote={(notePath, destFolder) => void moveNote(notePath, destFolder)}
          onTagClick={(tag) => setSwitcherQuery(`#${tag}`)}
        />
        <ResizeGutter
          width={sidebarWidth}
          direction={1}
          min={SIDEBAR_MIN}
          max={SIDEBAR_MAX}
          onResize={setSidebarWidth}
          onCommit={(w) => persistPanelWidth(SIDEBAR_WIDTH_KEY, w)}
          label="Resize sidebar"
        />
        <main className="editor">
          <TabBar
            tabs={tabDescs}
            activeId={activeId}
            onSelect={(id) => {
              const tab = tabs.find((t) => tabId(t) === id);
              if (tab) activateTab(tab);
            }}
            onClose={closeTab}
            theme={theme}
            onToggleTheme={toggleTheme}
            playerView={playerView}
            onTogglePlayerView={togglePlayerView}
          />
          {activeTab?.kind === 'note' ? (
            vault.open && vault.open.path === activeTab.path ? (
              <NoteView
                note={vault.open}
                onChange={vault.edit}
                wikilinks={wikilinks}
                playerView={playerView}
                editorRef={editorRef}
                onSelectionChange={setHasSelection}
              />
            ) : (
              <div className="note-loading" />
            )
          ) : activeTab?.kind === 'guide' ? (
            <GuideView wikilinks={wikilinks} />
          ) : activeTab?.kind === 'graph' ? (
            <GraphView notes={notes} onOpenNote={openNoteTab} />
          ) : activeTab?.kind === 'export' ? (
            <ExportView notes={notes} wikilinks={wikilinks} onImported={() => void vault.refresh()} />
          ) : activeTab?.kind === 'settings' ? (
            <SettingsView onAiSettingsChange={onAiSettingsChange} />
          ) : activeTab?.kind === 'demo' ? (
            <>
              <div className="demo-banner">
                <span>
                  An example study note to try things out on. Edits here aren’t saved; add it to
                  your vault to keep it.
                </span>
                <button className="ghost-btn" onClick={() => void addExampleNote()}>
                  {exampleExists ? 'Open the example note' : 'Add editable example note'}
                </button>
              </div>
              <NoteView
                note={exampleNote}
                onChange={setExampleDraft}
                wikilinks={wikilinks}
                playerView={playerView}
                editorRef={editorRef}
                onSelectionChange={setHasSelection}
              />
            </>
          ) : (
            <div className="editor-empty">
              <p>Nothing open.</p>
              <p className="tree-empty-hint">
                Ctrl+P jumps to a note, Ctrl+N creates one, and the book icon opens the guide.
              </p>
            </div>
          )}
          <StatusBar
            kind={viewKind}
            note={vault.open}
            backlinksCount={backlinks.length}
            onReload={() => void vault.reloadNote()}
            onOverwrite={vault.overwrite}
          />
        </main>
        {!backlinksCollapsed && (
          <ResizeGutter
            width={backlinksWidth}
            direction={-1}
            min={BACKLINKS_MIN}
            max={BACKLINKS_MAX}
            onResize={setBacklinksWidth}
            onCommit={(w) => persistPanelWidth(BACKLINKS_WIDTH_KEY, w)}
            label="Resize backlinks panel"
          />
        )}
        <BacklinksPanel
          mode={viewKind === 'demo' ? 'demo' : viewKind === 'note' ? 'note' : 'idle'}
          backlinks={backlinkItems}
          onOpen={openNoteTab}
          width={backlinksWidth}
          collapsed={backlinksCollapsed}
          onToggleCollapsed={toggleBacklinksCollapsed}
          tab={sidePanelTab}
          onSelectTab={selectSidePanelTab}
          assistant={
            aiEnabled ? (
              <AssistantPanel
                // A new note or view starts fresh and cancels any running answer.
                key={`${assistantPath ?? ''}:${playerView ? 'player' : 'dm'}`}
                note={assistantNote}
                blockedReason={assistantBlocked}
                editorRef={editorRef}
                canInsert={!playerView}
                hasSelection={hasSelection}
                wikilinks={wikilinks}
              />
            ) : undefined
          }
        />
      </div>

      {switcherQuery !== null && (
        <QuickSwitcher
          notes={notes}
          tags={tags}
          initialQuery={switcherQuery}
          onSelect={openNoteTab}
          onClose={() => setSwitcherQuery(null)}
        />
      )}
      {modal?.kind === 'create' && (
        <NoteNameModal
          title="New note"
          submitLabel="Create"
          initialValue={modal.initialValue ?? ''}
          templates={templateOptions}
          onSubmit={async (path, templateId) => {
            const template = await resolveTemplate(templateId);
            const name = path.replace(/\.md$/, '').split('/').pop() ?? path;
            await vault.create(path, applyTemplate(template, name));
            openNoteTab(path);
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'rename' && (
        <NoteNameModal
          title="Rename note"
          submitLabel="Rename"
          initialValue={modal.path.replace(/\.md$/, '')}
          onSubmit={(newPath) => renameNote(modal.path, newPath)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'delete' && (
        <ConfirmDeleteModal
          path={modal.path}
          onConfirm={() => deleteNote(modal.path)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'new-folder' && (
        <FolderNameModal
          initialValue={modal.parent === '' ? '' : `${modal.parent}/`}
          onSubmit={createFolder}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'delete-folder' && (
        <FolderDeleteModal
          path={modal.path}
          onConfirm={() => deleteFolder(modal.path)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'new-vault' && (
        <VaultNameModal onSubmit={createAndSwitchVault} onClose={() => setModal(null)} />
      )}
      {toast !== null && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}
