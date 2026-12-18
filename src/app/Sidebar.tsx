import { Fragment, useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import { NODE_COLORS, type TagInfo, type VaultNode } from '../../shared/types';
import { topLevelColor, type NodeColor } from '../lib/vaultTree';
import {
  BookIcon,
  ExportIcon,
  FolderIcon,
  FolderPlusIcon,
  GraphIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
} from '../ui/icons';
import { VaultSwitcher } from '../features/vaults/VaultSwitcher';

interface SidebarProps {
  vaultName: string;
  width: number;
  tree: VaultNode[];
  loading: boolean;
  loadError: string | null;
  activePath: string | null;
  folderColors: Record<string, NodeColor>;
  tags: TagInfo[];
  onOpenNote: (path: string) => void;
  onSwitchVault: (name: string) => void;
  onNewVault: () => void;
  onOpenSwitcher: () => void;
  onNewNote: () => void;
  onNewNoteInFolder: (parent: string) => void;
  onNewFolder: (parent: string) => void;
  onOpenGuide: () => void;
  onOpenGraph: () => void;
  onOpenExport: () => void;
  onOpenSettings: () => void;
  onAddExample: () => void;
  onRenameNote: (path: string) => void;
  onDeleteNote: (path: string) => void;
  onDeleteFolder: (path: string) => void;
  onSetFolderColor: (folder: string, color: NodeColor) => void;
  onMoveNote: (notePath: string, destFolder: string) => void;
  onTagClick: (tag: string) => void;
}

// dataTransfer type carrying the dragged note's vault path.
const NOTE_DND = 'application/x-vault-note';

// The folder a note lives in ('' = vault root).
const parentFolder = (notePath: string): string => {
  const i = notePath.lastIndexOf('/');
  return i === -1 ? '' : notePath.slice(0, i);
};

interface FolderRef {
  path: string;
  name: string;
  topLevel: boolean;
}

const nodeColor = (color: string): CSSProperties =>
  ({ '--node-color': `var(--c-${color})` }) as CSSProperties;

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

type MenuState =
  | { x: number; y: number; kind: 'file'; path: string }
  | { x: number; y: number; kind: 'folder'; folder: FolderRef };

interface TreeItemsProps {
  nodes: VaultNode[];
  depth: number;
  color: NodeColor;
  activePath: string | null;
  dragOverPath: string | null;
  onOpenNote: (path: string) => void;
  onFileMenu: (e: MouseEvent, path: string) => void;
  onFolderMenu: (e: MouseEvent, folder: FolderRef) => void;
  onMoveNote: (notePath: string, destFolder: string) => void;
  setDragOver: (path: string | null) => void;
}

// Drop a dragged note into `dest`, unless it already lives there.
function handleNoteDrop(
  e: React.DragEvent,
  dest: string,
  onMoveNote: (notePath: string, destFolder: string) => void,
  setDragOver: (path: string | null) => void,
) {
  e.preventDefault();
  e.stopPropagation();
  const notePath = e.dataTransfer.getData(NOTE_DND);
  setDragOver(null);
  if (notePath !== '') onMoveNote(notePath, dest);
}

function TreeItems({
  nodes,
  depth,
  color,
  activePath,
  dragOverPath,
  onOpenNote,
  onFileMenu,
  onFolderMenu,
  onMoveNote,
  setDragOver,
}: TreeItemsProps) {
  return (
    <>
      {nodes.map((node) =>
        node.kind === 'folder' ? (
          <Fragment key={node.path}>
            <div
              className={dragOverPath === node.path ? 'tree-folder drag-over' : 'tree-folder'}
              style={{ ...nodeColor(color), paddingLeft: 8 + depth * 14 }}
              onContextMenu={(e) =>
                onFolderMenu(e, { path: node.path, name: node.name, topLevel: depth === 0 })
              }
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                setDragOver(node.path);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => handleNoteDrop(e, node.path, onMoveNote, setDragOver)}
            >
              <FolderIcon />
              <span>{node.name}</span>
            </div>
            <TreeItems
              nodes={node.children}
              depth={depth + 1}
              color={color}
              activePath={activePath}
              dragOverPath={dragOverPath}
              onOpenNote={onOpenNote}
              onFileMenu={onFileMenu}
              onFolderMenu={onFolderMenu}
              onMoveNote={onMoveNote}
              setDragOver={setDragOver}
            />
          </Fragment>
        ) : (
          <button
            key={node.path}
            className={node.path === activePath ? 'tree-file active' : 'tree-file'}
            style={{ ...nodeColor(color), paddingLeft: 22 + depth * 14 }}
            draggable
            onClick={() => onOpenNote(node.path)}
            onContextMenu={(e) => onFileMenu(e, node.path)}
            onDragStart={(e) => {
              e.dataTransfer.setData(NOTE_DND, node.path);
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(e) => {
              // Dropping onto a note files it beside that note, in its folder.
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              setDragOver(parentFolder(node.path));
            }}
            onDragLeave={() => setDragOver(null)}
            onDrop={(e) => handleNoteDrop(e, parentFolder(node.path), onMoveNote, setDragOver)}
          >
            <span>{node.name}</span>
          </button>
        ),
      )}
    </>
  );
}

export function Sidebar({
  vaultName,
  width,
  tree,
  loading,
  loadError,
  activePath,
  folderColors,
  tags,
  onOpenNote,
  onSwitchVault,
  onNewVault,
  onOpenSwitcher,
  onNewNote,
  onNewNoteInFolder,
  onNewFolder,
  onOpenGuide,
  onOpenGraph,
  onOpenExport,
  onOpenSettings,
  onAddExample,
  onRenameNote,
  onDeleteNote,
  onDeleteFolder,
  onSetFolderColor,
  onMoveNote,
  onTagClick,
}: SidebarProps) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  // Folder path (or '' for the root area) currently under a drag, for highlight.
  const [dragOverPath, setDragOverPath] = useState<string | null>(null);

  useEffect(() => {
    if (!menu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menu]);

  const openFileMenu = (e: MouseEvent, path: string) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, kind: 'file', path });
  };

  const openFolderMenu = (e: MouseEvent, folder: FolderRef) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, kind: 'folder', folder });
  };

  return (
    <aside className="sidebar" style={{ width }}>
      <div className="sidebar-head">
        <VaultSwitcher activeName={vaultName} onSwitch={onSwitchVault} onNewVault={onNewVault} />
      </div>

      <div className="sidebar-actions">
        <button className="icon-btn" title="Open graph" onClick={onOpenGraph}>
          <GraphIcon />
        </button>
        <button className="icon-btn" title="Import & export" onClick={onOpenExport}>
          <ExportIcon />
        </button>
        <button className="icon-btn" title="Open guide" onClick={onOpenGuide}>
          <BookIcon />
        </button>
        <button className="icon-btn" title="Settings" onClick={onOpenSettings}>
          <SettingsIcon />
        </button>
        <span className="sidebar-actions-spacer" />
        <button className="icon-btn" title="New folder" onClick={() => onNewFolder('')}>
          <FolderPlusIcon />
        </button>
        <button className="icon-btn" title="New note (Ctrl+N)" onClick={onNewNote}>
          <PlusIcon />
        </button>
      </div>

      <button className="switcher-trigger" onClick={onOpenSwitcher}>
        <SearchIcon />
        <span>Quick switch…</span>
        <span className="kbd">Ctrl P</span>
      </button>

      <nav
        className={dragOverPath === '' ? 'tree drag-root' : 'tree'}
        onDragOver={(e) => {
          // Only the empty area (not a child row) targets the vault root.
          if (e.target === e.currentTarget) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            setDragOverPath('');
          }
        }}
        onDragLeave={(e) => {
          if (e.target === e.currentTarget) setDragOverPath(null);
        }}
        onDrop={(e) => {
          if (e.target !== e.currentTarget) return;
          e.preventDefault();
          const notePath = e.dataTransfer.getData(NOTE_DND);
          setDragOverPath(null);
          if (notePath !== '') onMoveNote(notePath, '');
        }}
      >
        {loadError !== null ? (
          <div className="tree-empty">
            <p>Can’t reach the vault.</p>
            <p className="tree-empty-hint">{loadError}</p>
          </div>
        ) : loading ? (
          <div className="tree-empty">
            <p className="tree-empty-hint">Loading vault…</p>
          </div>
        ) : tree.length === 0 ? (
          <div className="tree-empty">
            <p>No notes yet.</p>
            <p className="tree-empty-hint">
              Notes are plain markdown files in your vault folder.
            </p>
            <button className="primary-btn" onClick={onNewNote}>
              Create your first note
            </button>
            <button className="ghost-btn" onClick={onAddExample}>
              Add the example note
            </button>
          </div>
        ) : (
          tree.map((node, i) => (
            <TreeItems
              key={node.path}
              nodes={[node]}
              depth={0}
              color={folderColors[node.name] ?? topLevelColor(i)}
              activePath={activePath}
              dragOverPath={dragOverPath}
              onOpenNote={onOpenNote}
              onFileMenu={openFileMenu}
              onFolderMenu={openFolderMenu}
              onMoveNote={onMoveNote}
              setDragOver={setDragOverPath}
            />
          ))
        )}
      </nav>

      <div className="tag-pane">
        <div className="pane-title">Tags</div>
        {tags.length === 0 ? (
          <div className="empty-hint">No tags yet. Write #tags anywhere in a note.</div>
        ) : (
          <div className="tag-list">
            {tags.map((tag) => (
              <button key={tag.name} className="tag-chip" onClick={() => onTagClick(tag.name)}>
                #{tag.name}
                <span className="tag-count">{tag.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {menu && (
        <div
          className="menu-backdrop"
          onClick={() => setMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setMenu(null);
          }}
        >
          <div className="context-menu" style={{ left: menu.x, top: menu.y }}>
            {menu.kind === 'file' ? (
              <>
                <button
                  className="context-item"
                  onClick={() => {
                    setMenu(null);
                    onRenameNote(menu.path);
                  }}
                >
                  Rename…
                </button>
                <button
                  className="context-item danger"
                  onClick={() => {
                    setMenu(null);
                    onDeleteNote(menu.path);
                  }}
                >
                  Delete
                </button>
              </>
            ) : (
              <>
                <button
                  className="context-item"
                  onClick={() => {
                    setMenu(null);
                    onNewNoteInFolder(menu.folder.path);
                  }}
                >
                  New note here…
                </button>
                <button
                  className="context-item"
                  onClick={() => {
                    setMenu(null);
                    onNewFolder(menu.folder.path);
                  }}
                >
                  New subfolder…
                </button>
                <button
                  className="context-item danger"
                  onClick={() => {
                    setMenu(null);
                    onDeleteFolder(menu.folder.path);
                  }}
                >
                  Delete folder
                </button>
                {menu.folder.topLevel && (
                  <>
                    <div className="context-sep" />
                    <div className="context-label">Color</div>
                    {NODE_COLORS.map((color) => (
                      <button
                        key={color}
                        className="context-item"
                        onClick={() => {
                          setMenu(null);
                          onSetFolderColor(menu.folder.name, color);
                        }}
                      >
                        <span className="dot" style={dotColor(color)} />
                        {color[0].toUpperCase() + color.slice(1)}
                      </button>
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
