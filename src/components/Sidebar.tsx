import { Fragment, useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import type { VaultNode } from '../../shared/types';
import { tags } from '../data';
import { topLevelColor, type NodeColor } from '../vaultTree';
import { BookIcon, FolderIcon, PlusIcon, SearchIcon } from './icons';

interface SidebarProps {
  vaultName: string;
  tree: VaultNode[];
  loading: boolean;
  loadError: string | null;
  activePath: string | null;
  onOpenNote: (path: string) => void;
  onOpenSwitcher: () => void;
  onNewNote: () => void;
  onOpenGuide: () => void;
  onAddExample: () => void;
  onRenameNote: (path: string) => void;
  onDeleteNote: (path: string) => void;
}

const nodeColor = (color: string): CSSProperties =>
  ({ '--node-color': `var(--c-${color})` }) as CSSProperties;

interface MenuState {
  x: number;
  y: number;
  path: string;
}

interface TreeItemsProps {
  nodes: VaultNode[];
  depth: number;
  color: NodeColor;
  activePath: string | null;
  onOpenNote: (path: string) => void;
  onFileMenu: (e: MouseEvent, path: string) => void;
}

function TreeItems({ nodes, depth, color, activePath, onOpenNote, onFileMenu }: TreeItemsProps) {
  return (
    <>
      {nodes.map((node) =>
        node.kind === 'folder' ? (
          <Fragment key={node.path}>
            <div
              className="tree-folder"
              style={{ ...nodeColor(color), paddingLeft: 8 + depth * 14 }}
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
  onOpenNote,
  onOpenSwitcher,
  onNewNote,
  onOpenGuide,
  onAddExample,
  onRenameNote,
  onDeleteNote,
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
    setMenu({ x: e.clientX, y: e.clientY, path });
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="vault-badge">V</div>
        <div className="vault-name">{vaultName}</div>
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
              color={topLevelColor(i)}
              activePath={activePath}
              onOpenNote={onOpenNote}
              onFileMenu={openFileMenu}
            />
          ))
        )}
      </nav>

      <div className="tag-pane">
        <div className="pane-title">Tags</div>
        <div className="tag-list">
          {tags.map((tag) => (
            <span key={tag.name} className="tag-chip">
              #{tag.name}
              <span className="tag-count">{tag.count}</span>
            </span>
          ))}
        </div>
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
          </div>
        </div>
      )}
    </aside>
  );
}
