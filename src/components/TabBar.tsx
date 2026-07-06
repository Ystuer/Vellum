import type { CSSProperties } from 'react';
import type { Theme } from '../theme';
import type { NodeColor } from '../vaultTree';
import { CloseIcon, MoonIcon, SunIcon } from './icons';

export interface TabDesc {
  id: string;
  name: string;
  color?: NodeColor;
  badge?: string;
}

interface TabBarProps {
  tabs: TabDesc[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

export function TabBar({ tabs, activeId, onSelect, onClose, theme, onToggleTheme }: TabBarProps) {
  return (
    <div className="tabbar">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={tab.id === activeId ? 'tab active' : 'tab'}
          onClick={() => onSelect(tab.id)}
        >
          {tab.color !== undefined && <span className="dot" style={dotColor(tab.color)} />}
          <span className="tab-name">{tab.name}</span>
          {tab.badge !== undefined && <span className="tab-badge">{tab.badge}</span>}
          <button
            className="tab-close"
            title="Close tab"
            onClick={(e) => {
              e.stopPropagation();
              onClose(tab.id);
            }}
          >
            <CloseIcon />
          </button>
        </div>
      ))}
      <div className="tabbar-spacer" />
      <button className="icon-btn" title="Toggle theme" onClick={onToggleTheme}>
        {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
      </button>
    </div>
  );
}
