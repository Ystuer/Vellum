// The vault as a force-directed link graph (PROJECT.md §5): notes are nodes
// sized by connections and tinted with their folder color; wikilinks are
// edges. d3-force computes the layout, React renders the SVG.

import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import * as api from '../../lib/api';
import type { FlatNote } from '../../lib/vaultTree';

interface GraphViewProps {
  notes: FlatNote[];
  onOpenNote: (path: string) => void;
}

interface SimNode extends SimulationNodeDatum {
  id: string;
  name: string;
  color: string;
  degree: number;
}

type SimLink = SimulationLinkDatum<SimNode>;

interface Transform {
  x: number;
  y: number;
  k: number;
}

const nodeRadius = (degree: number) => 5 + Math.min(Math.sqrt(degree) * 2.5, 10);

// Pointer movement below this is a click (open the note), above it a drag.
const CLICK_SLOP_PX = 4;

export function GraphView({ notes, onOpenNote }: GraphViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [nodes, setNodes] = useState<SimNode[]>([]);
  const [links, setLinks] = useState<SimLink[]>([]);
  const [, setTick] = useState(0);
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, k: 1 });
  const [hovered, setHovered] = useState<string | null>(null);
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  const dragRef = useRef<{
    kind: 'node' | 'pan';
    node?: SimNode;
    startX: number;
    startY: number;
    origin: Transform;
    moved: boolean;
  } | null>(null);

  const colorOf = (path: string) => notes.find((note) => note.path === path)?.color ?? 'blue';

  useEffect(() => {
    let cancelled = false;
    api
      .fetchGraph()
      .then((graph) => {
        if (cancelled) return;
        const degree = new Map<string, number>();
        for (const link of graph.links) {
          degree.set(link.source, (degree.get(link.source) ?? 0) + 1);
          degree.set(link.target, (degree.get(link.target) ?? 0) + 1);
        }
        const simNodes: SimNode[] = graph.nodes.map((node) => ({
          id: node.path,
          name: node.name,
          color: colorOf(node.path),
          degree: degree.get(node.path) ?? 0,
        }));
        const simLinks: SimLink[] = graph.links.map((link) => ({ ...link }));

        const rect = containerRef.current?.getBoundingClientRect();
        const width = rect?.width ?? 800;
        const height = rect?.height ?? 600;
        simRef.current?.stop();
        simRef.current = createSimulation(simNodes, simLinks, width, height, () =>
          setTick((t) => t + 1),
        );
        setNodes(simNodes);
        setLinks(simLinks);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the graph.');
      });
    return () => {
      cancelled = true;
      simRef.current?.stop();
    };
    // Rebuild only on mount: the tab remounts on activation, which is when
    // fresh data matters. Colors from `notes` are read at build time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toGraphCoords = (e: { clientX: number; clientY: number }) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const cx = e.clientX - (rect?.left ?? 0);
    const cy = e.clientY - (rect?.top ?? 0);
    return { x: (cx - transform.x) / transform.k, y: (cy - transform.y) / transform.k };
  };

  const onWheel = (e: WheelEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const cx = e.clientX - (rect?.left ?? 0);
    const cy = e.clientY - (rect?.top ?? 0);
    setTransform((t) => {
      const k = Math.min(4, Math.max(0.2, t.k * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      // Keep the point under the cursor fixed while zooming.
      return { k, x: cx - ((cx - t.x) / t.k) * k, y: cy - ((cy - t.y) / t.k) * k };
    });
  };

  const onNodePointerDown = (e: PointerEvent, node: SimNode) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: 'node',
      node,
      startX: e.clientX,
      startY: e.clientY,
      origin: transform,
      moved: false,
    };
    simRef.current?.alphaTarget(0.3).restart();
  };

  const onPointerDown = (e: PointerEvent) => {
    dragRef.current = {
      kind: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origin: transform,
      moved: false,
    };
  };

  const onPointerMove = (e: PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > CLICK_SLOP_PX) drag.moved = true;
    if (drag.kind === 'pan') {
      setTransform({ ...drag.origin, x: drag.origin.x + dx, y: drag.origin.y + dy });
    } else if (drag.node) {
      const point = toGraphCoords(e);
      drag.node.fx = point.x;
      drag.node.fy = point.y;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (drag.kind === 'node' && drag.node) {
      simRef.current?.alphaTarget(0);
      drag.node.fx = null;
      drag.node.fy = null;
      if (!drag.moved) {
        e.stopPropagation();
        onOpenNote(drag.node.id);
      }
    }
  };

  const neighborsOfHovered = new Set<string>();
  if (hovered !== null) {
    neighborsOfHovered.add(hovered);
    for (const link of links) {
      const source = typeof link.source === 'object' ? link.source.id : String(link.source);
      const target = typeof link.target === 'object' ? link.target.id : String(link.target);
      if (source === hovered) neighborsOfHovered.add(target);
      if (target === hovered) neighborsOfHovered.add(source);
    }
  }

  if (error !== null) {
    return (
      <div className="graph-view">
        <div className="graph-empty">{error}</div>
      </div>
    );
  }
  if (nodes.length === 0) {
    return (
      <div className="graph-view">
        <div className="graph-empty">
          The vault is empty — the graph draws itself as notes and wikilinks appear.
        </div>
      </div>
    );
  }

  return (
    <div className="graph-view" ref={containerRef}>
      <svg
        className="graph-svg"
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}>
          {links.map((link, i) => {
            const source = link.source as SimNode;
            const target = link.target as SimNode;
            if (typeof source !== 'object' || typeof target !== 'object') return null;
            const dimmed = hovered !== null && !(
              neighborsOfHovered.has(source.id) && neighborsOfHovered.has(target.id) &&
              (source.id === hovered || target.id === hovered)
            );
            return (
              <line
                key={i}
                className={dimmed ? 'graph-link dimmed' : 'graph-link'}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
              />
            );
          })}
          {nodes.map((node) => {
            const dimmed = hovered !== null && !neighborsOfHovered.has(node.id);
            return (
              <g
                key={node.id}
                className={dimmed ? 'graph-node dimmed' : 'graph-node'}
                transform={`translate(${node.x ?? 0} ${node.y ?? 0})`}
                onPointerDown={(e) => onNodePointerDown(e, node)}
                onPointerEnter={() => setHovered(node.id)}
                onPointerLeave={() => setHovered(null)}
              >
                <circle r={nodeRadius(node.degree)} fill={`var(--c-${node.color})`} />
                <text y={nodeRadius(node.degree) + 12}>{node.name}</text>
              </g>
            );
          })}
        </g>
      </svg>
      {links.length === 0 && (
        <div className="graph-hint">
          No links yet — write a {'[[wikilink]]'} in a note and the connection shows up here.
        </div>
      )}
    </div>
  );
}

function createSimulation(
  nodes: SimNode[],
  links: SimLink[],
  width: number,
  height: number,
  onTick: () => void,
): Simulation<SimNode, SimLink> {
  return forceSimulation<SimNode, SimLink>(nodes)
    .force(
      'link',
      forceLink<SimNode, SimLink>(links)
        .id((node) => node.id)
        .distance(70)
        .strength(0.4),
    )
    .force('charge', forceManyBody().strength(-180))
    .force('center', forceCenter(width / 2, height / 2))
    .force('collide', forceCollide<SimNode>().radius((node) => nodeRadius(node.degree) + 14))
    .force('x', forceX(width / 2).strength(0.05))
    .force('y', forceY(height / 2).strength(0.05))
    .on('tick', onTick);
}
