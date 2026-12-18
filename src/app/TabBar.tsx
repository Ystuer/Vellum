import type { CSSProperties } from 'react';
import type { Theme } from '../lib/theme';
import type { NodeColor } from '../lib/vaultTree';
import { CloseIcon, EyeIcon, EyeOffIcon, MoonIcon, SunIcon } from '../ui/icons';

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
  playerView: boolean;
  onTogglePlayerView: () => void;
}

const dotColor = (color: string): CSSProperties =>
  ({ '--dot-color': `var(--c-${color})` }) as CSSProperties;

export function TabBar({
  tabs,
  activeId,
  onSelect,
  onClose,
  theme,
  onToggleTheme,
  playerView,
  onTogglePlayerView,
}: TabBarProps) {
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
      {playerView && <span className="player-view-badge">player view</span>}
      <button
        className={playerView ? 'icon-btn player-view-on' : 'icon-btn'}
        title={playerView ? 'Player view — secrets hidden. Switch to DM view' : 'Switch to player view (hides secrets)'}
        onClick={onTogglePlayerView}
      >
        {playerView ? <EyeOffIcon /> : <EyeIcon />}
      </button>
      <button className="icon-btn" title="Toggle theme" onClick={onToggleTheme}>
        {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
      </button>
    </div>
  );
}
