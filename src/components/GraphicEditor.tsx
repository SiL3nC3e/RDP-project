import { useCallback, useEffect, useRef, useState } from 'react';
import type { Net } from '../net/types';
import {
  addPlace,
  addTransition,
  deleteArc,
  deleteNode,
  getCurve,
  listArcs,
  moveNode,
  renameNode,
  setArc,
  setCurve,
  setTokens,
} from '../net/ops';
import { arcGeom } from './geometry';

type Tool = 'select' | 'place' | 'transition' | 'arc' | 'delete';

type Props = {
  net: Net;
  onChange: (net: Net) => void;
  readOnly?: boolean;
  propsCollapsed?: boolean;
  onToggleProps?: () => void;
};

const GRID = 20;
const MIN_Z = 0.15;
const MAX_Z = 4;

export function GraphicEditor({ net, onChange, readOnly, propsCollapsed, onToggleProps }: Props) {
  const [tool, setTool] = useState<Tool>('select');
  const [selected, setSelected] = useState<string | null>(null);
  const [arcFrom, setArcFrom] = useState<string | null>(null);
  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [zoom, setZoom] = useState(1);
  const [spaceDown, setSpaceDown] = useState(false);
  const [snap, setSnap] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  const drag = useRef<
    | { kind: 'node'; id: string; ox: number; oy: number }
    | { kind: 'pan'; ox: number; oy: number; px: number; py: number }
    | { kind: 'curve'; from: string; to: string; midX: number; midY: number; px: number; py: number }
    | null
  >(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const didPan = useRef(false);
  const netRef = useRef(net);
  netRef.current = net;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpaceDown(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    if (!readOnly) return;
    setTool('select');
    setArcFrom(null);
  }, [readOnly]);

  // non-passive wheel so preventDefault works
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onW = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      const r = el.getBoundingClientRect();
      const sx = e.clientX - r.left;
      const sy = e.clientY - r.top;
      setZoom((z0) => {
        const z = Math.min(MAX_Z, Math.max(MIN_Z, z0 * factor));
        setPan((p0) => {
          const wx = (sx - p0.x) / z0;
          const wy = (sy - p0.y) / z0;
          return { x: sx - wx * z, y: sy - wy * z };
        });
        return z;
      });
    };
    el.addEventListener('wheel', onW, { passive: false });
    return () => el.removeEventListener('wheel', onW);
  }, []);

  const pos = (id: string) => {
    const p = net.places.find((x) => x.id === id);
    if (p) return { x: p.x ?? 0, y: p.y ?? 0, kind: 'place' as const };
    const t = net.transitions.find((x) => x.id === id);
    if (t) return { x: t.x ?? 0, y: t.y ?? 0, kind: 'trans' as const };
    return null;
  };

  /** Screen client → world (canvas) coords. */
  const worldPoint = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return {
      x: (clientX - r.left - pan.x) / zoom,
      y: (clientY - r.top - pan.y) / zoom,
    };
  }, [pan.x, pan.y, zoom]);

  const snapCoord = (v: number) => (snap ? Math.round(v / GRID) * GRID : v);

  const fitView = () => {
    const nodes = [
      ...net.places.map((p) => ({ x: p.x ?? 0, y: p.y ?? 0 })),
      ...net.transitions.map((t) => ({ x: t.x ?? 0, y: t.y ?? 0 })),
    ];
    const wrap = wrapRef.current;
    if (!wrap || nodes.length === 0) {
      setZoom(1);
      setPan({ x: 40, y: 40 });
      return;
    }
    const pad = 60;
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const n of nodes) {
      minX = Math.min(minX, n.x - 30);
      minY = Math.min(minY, n.y - 30);
      maxX = Math.max(maxX, n.x + 30);
      maxY = Math.max(maxY, n.y + 40);
    }
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    const bw = maxX - minX || 1;
    const bh = maxY - minY || 1;
    const z = Math.min(MAX_Z, Math.max(MIN_Z, Math.min((w - pad * 2) / bw, (h - pad * 2) / bh)));
    setZoom(z);
    setPan({
      x: (w - bw * z) / 2 - minX * z,
      y: (h - bh * z) / 2 - minY * z,
    });
  };

  const zoomAt = (clientX: number, clientY: number, nextZ: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const z = Math.min(MAX_Z, Math.max(MIN_Z, nextZ));
    const r = svg.getBoundingClientRect();
    const sx = clientX - r.left;
    const sy = clientY - r.top;
    const wx = (sx - pan.x) / zoom;
    const wy = (sy - pan.y) / zoom;
    setZoom(z);
    setPan({ x: sx - wx * z, y: sy - wy * z });
  };

  const onCanvasClick = (e: React.MouseEvent) => {
    if (didPan.current) {
      didPan.current = false;
      return;
    }
    if (e.target !== svgRef.current && (e.target as Element).tagName !== 'rect') return;
    // only empty bg (grid rect or svg)
    const t = e.target as Element;
    if (t !== svgRef.current && t.getAttribute('data-bg') !== '1') return;
    if (readOnly) {
      setSelected(null);
      return;
    }
    const { x, y } = worldPoint(e.clientX, e.clientY);
    if (tool === 'place') onChange(addPlace(net, snapCoord(x), snapCoord(y)));
    else if (tool === 'transition') onChange(addTransition(net, snapCoord(x), snapCoord(y)));
    else if (tool === 'select') setSelected(null);
    else if (tool === 'arc') setArcFrom(null);
  };

  const onNodeClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (didPan.current) {
      didPan.current = false;
      return;
    }
    if (readOnly) {
      setSelected(id);
      return;
    }
    if (tool === 'delete') {
      onChange(deleteNode(net, id));
      setSelected(null);
      return;
    }
    if (tool === 'arc') {
      if (!arcFrom) {
        setArcFrom(id);
        setSelected(id);
        return;
      }
      if (arcFrom !== id) {
        const a = pos(arcFrom);
        const b = pos(id);
        if (a && b && a.kind !== b.kind) onChange(setArc(net, arcFrom, id, 1));
      }
      setArcFrom(null);
      setSelected(null);
      return;
    }
    setSelected(id);
  };

  const onArcClick = (e: React.MouseEvent, from: string, to: string) => {
    e.stopPropagation();
    if (readOnly) {
      setSelected(`arc:${from}->${to}`);
      return;
    }
    if (tool === 'delete') onChange(deleteArc(net, from, to));
    else setSelected(`arc:${from}->${to}`);
  };

  const startPan = (e: React.MouseEvent) => {
    drag.current = {
      kind: 'pan',
      ox: e.clientX,
      oy: e.clientY,
      px: pan.x,
      py: pan.y,
    };
    didPan.current = false;
  };

  const onBgMouseDown = (e: React.MouseEvent) => {
    const panMode = spaceDown || e.button === 1 || (e.button === 0 && tool === 'select' && !e.shiftKey);
    // pan on empty: middle, space, or select-tool left on bg
    const t = e.target as Element;
    const onEmpty = t === svgRef.current || t.getAttribute('data-bg') === '1';
    if (e.button === 1 || spaceDown) {
      e.preventDefault();
      startPan(e);
      return;
    }
    if (onEmpty && tool === 'select' && e.button === 0 && panMode) {
      startPan(e);
    }
  };

  const onNodeMouseDown = (e: React.MouseEvent, id: string) => {
    if (spaceDown || e.button === 1) {
      e.preventDefault();
      e.stopPropagation();
      startPan(e);
      return;
    }
    if (readOnly || tool !== 'select' || e.button !== 0) return;
    e.stopPropagation();
    const p = pos(id);
    if (!p) return;
    const { x, y } = worldPoint(e.clientX, e.clientY);
    drag.current = { kind: 'node', id, ox: x - p.x, oy: y - p.y };
    setSelected(id);
  };

  const onCurveMouseDown = (
    e: React.MouseEvent,
    from: string,
    to: string,
    midX: number,
    midY: number,
    px: number,
    py: number,
  ) => {
    if (readOnly || tool === 'delete' || spaceDown) return;
    e.stopPropagation();
    setSelected(`arc:${from}->${to}`);
    drag.current = { kind: 'curve', from, to, midX, midY, px, py };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.kind === 'pan') {
      const dx = e.clientX - d.ox;
      const dy = e.clientY - d.oy;
      if (Math.abs(dx) + Math.abs(dy) > 3) didPan.current = true;
      setPan({ x: d.px + dx, y: d.py + dy });
      return;
    }
    if (d.kind === 'node') {
      const { x, y } = worldPoint(e.clientX, e.clientY);
      onChange(
        moveNode(netRef.current, d.id, snapCoord(x - d.ox), snapCoord(y - d.oy)),
      );
      return;
    }
    if (d.kind === 'curve') {
      const { x, y } = worldPoint(e.clientX, e.clientY);
      const curve = (x - d.midX) * d.px + (y - d.midY) * d.py;
      onChange(setCurve(netRef.current, d.from, d.to, Math.round(curve)));
    }
  };

  const onMouseUp = () => {
    drag.current = null;
  };

  const selectedPlace = net.places.find((p) => p.id === selected);
  const selectedTrans = net.transitions.find((t) => t.id === selected);
  const selectedArc = selected?.startsWith('arc:')
    ? (() => {
        const [from, to] = selected.slice(4).split('->');
        const arc = listArcs(net).find((a) => a.from === from && a.to === to);
        return arc
          ? { from, to, weight: arc.weight, curve: getCurve(net, from, to) }
          : null;
      })()
    : null;

  const arcs = listArcs(net);
  const panning = spaceDown || drag.current?.kind === 'pan';

  // grid pattern in world space via transform
  const gridSize = GRID;

  return (
    <div className="graphic">
      <div className="tools">
        {(
          [
            ['select', 'Selection'],
            ['place', 'Place'],
            ['transition', 'Transition'],
            ['arc', 'Arc'],
            ['delete', 'Supprimer'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={!readOnly && tool === k ? 'active' : ''}
            disabled={readOnly && k !== 'select'}
            onClick={() => {
              setTool(k);
              setArcFrom(null);
            }}
          >
            {label}
          </button>
        ))}
        <span className="sep" />
        <button type="button" onClick={() => zoomAt(
          (svgRef.current?.getBoundingClientRect().left ?? 0) + (wrapRef.current?.clientWidth ?? 0) / 2,
          (svgRef.current?.getBoundingClientRect().top ?? 0) + (wrapRef.current?.clientHeight ?? 0) / 2,
          zoom * 1.2,
        )}>
          +
        </button>
        <button type="button" onClick={() => zoomAt(
          (svgRef.current?.getBoundingClientRect().left ?? 0) + (wrapRef.current?.clientWidth ?? 0) / 2,
          (svgRef.current?.getBoundingClientRect().top ?? 0) + (wrapRef.current?.clientHeight ?? 0) / 2,
          zoom / 1.2,
        )}>
          −
        </button>
        <button type="button" onClick={fitView}>
          Ajuster
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 40, y: 40 });
          }}
        >
          100%
        </button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <span className="sep" />
        <button
          type="button"
          className={showGrid ? 'active' : ''}
          onClick={() => setShowGrid((g) => !g)}
        >
          Grille
        </button>
        <button
          type="button"
          className={snap ? 'active' : ''}
          onClick={() => setSnap((s) => !s)}
        >
          Magnetisme
        </button>
        {onToggleProps && (
          <button type="button" onClick={onToggleProps}>
            {propsCollapsed ? 'Proprietes ▾' : 'Proprietes ▴'}
          </button>
        )}
        {arcFrom && <span className="hint">Cliquez la cible…</span>}
        {spaceDown && <span className="hint">Pan (espace)</span>}
      </div>

      <div className="canvas-wrap" ref={wrapRef}>
        <svg
          ref={svgRef}
          className="canvas"
          onClick={onCanvasClick}
          onMouseDown={onBgMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onContextMenu={(e) => e.preventDefault()}
          style={{ cursor: panning ? 'grabbing' : spaceDown ? 'grab' : 'default' }}
        >
          <defs>
            <marker
              id="arrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0,0 L6,3 L0,6 Z" fill="#333" />
            </marker>
            <marker
              id="arrow-sel"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0,0 L6,3 L0,6 Z" fill="#c00" />
            </marker>
            <pattern
              id="grid"
              width={gridSize}
              height={gridSize}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
                fill="none"
                stroke="#e2e6ea"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
            {/* huge hit/grid plane in world space */}
            <rect
              data-bg="1"
              x={-50000}
              y={-50000}
              width={100000}
              height={100000}
              fill={showGrid ? 'url(#grid)' : '#fafbfc'}
            />

            {arcs.map((a) => {
              const from = pos(a.from);
              const to = pos(a.to);
              if (!from || !to) return null;
              const g = arcGeom(from.x, from.y, from.kind, to.x, to.y, to.kind, a.curve);
              const key = `${a.from}->${a.to}`;
              const sel = selected === `arc:${key}`;
              const d = `M ${g.x1} ${g.y1} Q ${g.cx} ${g.cy} ${g.x2} ${g.y2}`;
              return (
                <g key={key}>
                  {/* wide invisible hit path */}
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    onClick={(e) => onArcClick(e, a.from, a.to)}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={sel ? '#c00' : '#333'}
                    strokeWidth={sel ? 2.5 : 1.5}
                    markerEnd={sel ? 'url(#arrow-sel)' : 'url(#arrow)'}
                    style={{ pointerEvents: 'none' }}
                  />
                  <circle
                    cx={g.mx}
                    cy={g.my}
                    r={10}
                    fill="#fff"
                    stroke="#999"
                    onClick={(e) => onArcClick(e, a.from, a.to)}
                  />
                  <text
                    x={g.mx}
                    y={g.my + 4}
                    textAnchor="middle"
                    fontSize="11"
                    style={{ pointerEvents: 'none' }}
                  >
                    {a.weight}
                  </text>
                  {sel && (
                    <circle
                      cx={g.mx}
                      cy={g.my}
                      r={6}
                      fill="#06c"
                      stroke="#fff"
                      strokeWidth={1.5}
                      style={{ cursor: 'ns-resize' }}
                      onMouseDown={(e) =>
                        onCurveMouseDown(e, a.from, a.to, g.midX, g.midY, g.perpX, g.perpY)
                      }
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onChange(setCurve(net, a.from, a.to, 0));
                      }}
                    />
                  )}
                </g>
              );
            })}

            {net.places.map((p) => (
              <g
                key={p.id}
                transform={`translate(${p.x ?? 0},${p.y ?? 0})`}
                onClick={(e) => onNodeClick(e, p.id)}
                onMouseDown={(e) => onNodeMouseDown(e, p.id)}
                style={{ cursor: tool === 'select' ? 'grab' : 'pointer' }}
              >
                <circle
                  r={20}
                  fill="#fafafa"
                  stroke={selected === p.id ? '#06c' : '#222'}
                  strokeWidth={selected === p.id ? 3 : 2}
                />
                {p.tokens > 0 && (
                  <text y={5} textAnchor="middle" fontSize="12" fontWeight="bold">
                    {p.tokens}
                  </text>
                )}
                <text y={34} textAnchor="middle" fontSize="12">
                  {p.name}
                </text>
              </g>
            ))}

            {net.transitions.map((t) => (
              <g
                key={t.id}
                transform={`translate(${t.x ?? 0},${t.y ?? 0})`}
                onClick={(e) => onNodeClick(e, t.id)}
                onMouseDown={(e) => onNodeMouseDown(e, t.id)}
                style={{ cursor: tool === 'select' ? 'grab' : 'pointer' }}
              >
                <rect
                  x={-8}
                  y={-18}
                  width={16}
                  height={36}
                  fill="#222"
                  stroke={selected === t.id ? '#06c' : '#222'}
                  strokeWidth={selected === t.id ? 3 : 0}
                />
                <text y={34} textAnchor="middle" fontSize="12">
                  {t.name}
                </text>
              </g>
            ))}
          </g>
        </svg>
      </div>

      {!propsCollapsed && (
        <div className="props">
          {selectedPlace && (
            <>
              <label>
                Nom
                <input
                  value={selectedPlace.name}
                  readOnly={readOnly}
                  onChange={(e) => onChange(renameNode(net, selectedPlace.id, e.target.value))}
                />
              </label>
              <label>
                Jetons (M0)
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={selectedPlace.tokens}
                  readOnly={readOnly}
                  onChange={(e) =>
                    onChange(
                      setTokens(net, selectedPlace.id, Math.max(0, Math.floor(+e.target.value || 0))),
                    )
                  }
                />
              </label>
            </>
          )}
          {selectedTrans && (
            <label>
              Nom
              <input
                value={selectedTrans.name}
                readOnly={readOnly}
                onChange={(e) => onChange(renameNode(net, selectedTrans.id, e.target.value))}
              />
            </label>
          )}
          {selectedArc && (
            <>
              <label>
                Poids
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={selectedArc.weight}
                  readOnly={readOnly}
                  onChange={(e) => {
                    const w = Math.max(1, Math.floor(+e.target.value || 1));
                    onChange(setArc(net, selectedArc.from, selectedArc.to, w));
                  }}
                />
              </label>
              <label>
                Courbe
                <input
                  type="number"
                  step={1}
                  value={selectedArc.curve}
                  readOnly={readOnly}
                  onChange={(e) =>
                    onChange(setCurve(net, selectedArc.from, selectedArc.to, +e.target.value || 0))
                  }
                />
              </label>
            </>
          )}
          {!selectedPlace && !selectedTrans && !selectedArc && (
            <span className="muted">
              {readOnly
                ? 'Apercu · molette = zoom · espace/vide = pan'
                : 'Selectionnez un element · molette = zoom · espace/vide = pan'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
