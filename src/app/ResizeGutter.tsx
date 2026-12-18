// A draggable vertical splitter that sits on the seam between two columns.
// It reports a new width for the panel it controls; the parent owns the width
// state (and persistence). Uses window listeners during the drag so it keeps
// tracking even when the pointer moves over the editor or other panels.

import { useCallback, useRef, useState } from 'react';

interface ResizeGutterProps {
  /** Current width of the panel this gutter resizes, in px. */
  width: number;
  /** +1 when the panel is to the LEFT of the gutter (drag right → wider);
   *  -1 when the panel is to the RIGHT (drag right → narrower). */
  direction: 1 | -1;
  min: number;
  max: number;
  /** Live update during the drag. */
  onResize: (width: number) => void;
  /** Fired once on release, for persistence. */
  onCommit: (width: number) => void;
  label: string;
}

export function ResizeGutter({
  width,
  direction,
  min,
  max,
  onResize,
  onCommit,
  label,
}: ResizeGutterProps) {
  const [dragging, setDragging] = useState(false);
  // Latest width mirrored for the pointerup handler (closes over stale state).
  const latest = useRef(width);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = width;
      latest.current = startWidth;
      setDragging(true);
      document.body.classList.add('resizing');

      const onMove = (ev: PointerEvent) => {
        const next = Math.min(max, Math.max(min, startWidth + (ev.clientX - startX) * direction));
        latest.current = next;
        onResize(next);
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        document.body.classList.remove('resizing');
        setDragging(false);
        onCommit(latest.current);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [width, direction, min, max, onResize, onCommit],
  );

  return (
    <div
      className={dragging ? 'resize-gutter dragging' : 'resize-gutter'}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      onPointerDown={onPointerDown}
    />
  );
}
