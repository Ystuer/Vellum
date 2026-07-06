import type { ReactNode } from 'react';

interface PanelProps {
  title: string;
  meta?: string;
  children: ReactNode;
}

export function Panel({ title, meta, children }: PanelProps) {
  return (
    <div className="panel">
      <div className="panel-head">
        <span className="pane-title">{title}</span>
        {meta && <span className="panel-meta">{meta}</span>}
      </div>
      {children}
    </div>
  );
}
