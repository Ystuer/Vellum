import { Fragment, useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import { NODE_COLORS, type TagInfo, type VaultNode } from '../../shared/types';
import { topLevelColor, type NodeColor } from '../vaultTree';
import { BookIcon, ExportIcon, FolderIcon, GraphIcon, PlusIcon, SearchIcon } from './icons';

interface SidebarProps {
  vaultName: string;
  tree: VaultNode[];
  loading: boolean;
  loadError: string | null;
  activePath: string | null;
  folderColors: Record<string, NodeColor>;
  tags: TagInfo[];
  onOpenNote: (path: string) => void;
  onOpenSwitcher: () => void;
  onNewNote: () => void;
  onOpenGuide: () => void;
  onOpenGraph: () => void;
  onOpenExport: () => void;
  onAddExample: () => void;
  onRenameNote: (path: string) => void;
  onDeleteNote: (path: string) => void;
  onSetFolderColor: (folder: string, color: NodeColor) => void;
  onTagClick: (tag: string) => void;
}

const nodeColor = (color: string): CSSProperties =>
  ({ '--node-color': `var(--c-${color})` }) as CSSProperties;

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

type MenuState =
  | { x: number; y: number; kind: 'file'; path: string }
  | { x: number; y: number; kind: 'folder'; name: string };

interface TreeItemsProps {
  nodes: VaultNode[];
  depth: number;
  color: NodeColor;
  activePath: string | null;
  onOpenNote: (path: string) => void;
  onFileMenu: (e: MouseEvent, path: string) => void;
  onFolderMenu: (e: MouseEvent, name: string) => void;
}

function TreeItems({
  nodes,
  depth,
  color,
  activePath,
  onOpenNote,
  onFileMenu,
  onFolderMenu,
}: TreeItemsProps) {
  return (
    <>
      {nodes.map((node) =>
        node.kind === 'folder' ? (
          <Fragment key={node.path}>
            <div
              className="tree-folder"
              style={{ ...nodeColor(color), paddingLeft: 8 + depth * 14 }}
              onContextMenu={
                // Colors are configured per top-level folder; children inherit.
                depth === 0 ? (e) => onFolderMenu(e, node.name) : undefined
              }
            >
              <FolderIcon />
              <span>{node.name}</span>
            </div>
            <TreeItems
              nodes={node.children}
              depth={depth + 1}
              color={color}
              activePath={activePath}
              onOpenNote={onOpenNote}
              onFileMenu={onFileMenu}
              onFolderMenu={onFolderMenu}
            />
          </Fragment>
        ) : (
          <button
            key={node.path}
            className={node.path === activePath ? 'tree-file active' : 'tree-file'}
            style={{ ...nodeColor(color), paddingLeft: 22 + depth * 14 }}
            onClick={() => onOpenNote(node.path)}
            onContextMenu={(e) => onFileMenu(e, node.path)}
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
  tree,
  loading,
  loadError,
  activePath,
  folderColors,
  tags,
  onOpenNote,
  onOpenSwitcher,
  onNewNote,
  onOpenGuide,
  onOpenGraph,
  onOpenExport,
  onAddExample,
  onRenameNote,
  onDeleteNote,
  onSetFolderColor,
  onTagClick,
}: SidebarProps) {
  const [menu, setMenu] = useState<MenuState | null>(null);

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

  const openFolderMenu = (e: MouseEvent, name: string) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, kind: 'folder', name });
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="vault-badge">V</div>
        <div className="vault-name">{vaultName}</div>
        <button className="icon-btn" title="Open graph" onClick={onOpenGraph}>
          <GraphIcon />
        </button>
        <button className="icon-btn" title="Import & export" onClick={onOpenExport}>
          <ExportIcon />
        </button>
        <button className="icon-btn" title="Open guide" onClick={onOpenGuide}>
          <BookIcon />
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

      <nav className="tree">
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
              onOpenNote={onOpenNote}
              onFileMenu={openFileMenu}
              onFolderMenu={openFolderMenu}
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
              NODE_COLORS.map((color) => (
                <button
                  key={color}
                  className="context-item"
                  onClick={() => {
                    setMenu(null);
                    onSetFolderColor(menu.name, color);
                  }}
                >
                  <span className="dot" style={dotColor(color)} />
                  {color[0].toUpperCase() + color.slice(1)}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
