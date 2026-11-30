import { useRef, useState } from 'react';
import type { Net } from '../net/types';
import {
  addPlace,
  addTransition,
  deleteArc,
  deleteNode,
  listArcs,
  moveNode,
  renameNode,
  setArc,
  setTokens,
} from '../net/ops';

type Tool = 'select' | 'place' | 'transition' | 'arc' | 'delete';

type Props = {
  net: Net;
  onChange: (net: Net) => void;
};

export function GraphicEditor({ net, onChange }: Props) {
  const [tool, setTool] = useState<Tool>('select');
  const [selected, setSelected] = useState<string | null>(null);
  const [arcFrom, setArcFrom] = useState<string | null>(null);
  const drag = useRef<{ id: string; ox: number; oy: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const pos = (id: string) => {
    const p = net.places.find((x) => x.id === id);
    if (p) return { x: p.x ?? 0, y: p.y ?? 0, kind: 'place' as const };
    const t = net.transitions.find((x) => x.id === id);
    if (t) return { x: t.x ?? 0, y: t.y ?? 0, kind: 'trans' as const };
    return null;
  };

  const svgPoint = (e: React.MouseEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  const onCanvasClick = (e: React.MouseEvent) => {
    if (e.target !== svgRef.current) return;
    const { x, y } = svgPoint(e);
    if (tool === 'place') onChange(addPlace(net, x, y));
    else if (tool === 'transition') onChange(addTransition(net, x, y));
    else if (tool === 'select') setSelected(null);
    else if (tool === 'arc') setArcFrom(null);
  };

  const onNodeClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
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
        if (a && b && a.kind !== b.kind) {
          onChange(setArc(net, arcFrom, id, 1));
        }
      }
      setArcFrom(null);
      setSelected(null);
      return;
    }
    setSelected(id);
  };

  const onArcClick = (e: React.MouseEvent, from: string, to: string) => {
    e.stopPropagation();
    if (tool === 'delete') onChange(deleteArc(net, from, to));
    else setSelected(`arc:${from}->${to}`);
  };

  const onMouseDown = (e: React.MouseEvent, id: string) => {
    if (tool !== 'select') return;
    e.stopPropagation();
    const p = pos(id);
    if (!p) return;
    const { x, y } = svgPoint(e);
    drag.current = { id, ox: x - p.x, oy: y - p.y };
    setSelected(id);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!drag.current) return;
    const { x, y } = svgPoint(e);
    onChange(moveNode(net, drag.current.id, x - drag.current.ox, y - drag.current.oy));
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
        return arc ? { from, to, weight: arc.weight } : null;
      })()
    : null;

  const arcs = listArcs(net);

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
            className={tool === k ? 'active' : ''}
            onClick={() => {
              setTool(k);
              setArcFrom(null);
            }}
          >
            {label}
          </button>
        ))}
        {arcFrom && <span className="hint">Cliquez la cible…</span>}
      </div>

      <svg
        ref={svgRef}
        className="canvas"
        viewBox="0 0 800 400"
        onClick={onCanvasClick}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        <defs>
          <marker
            id="arrow"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L6,3 L0,6 Z" fill="#333" />
          </marker>
        </defs>

        {arcs.map((a) => {
          const from = pos(a.from);
          const to = pos(a.to);
          if (!from || !to) return null;
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const len = Math.hypot(dx, dy) || 1;
          const padFrom = from.kind === 'place' ? 22 : 14;
          const padTo = to.kind === 'place' ? 22 : 14;
          const x1 = from.x + (dx / len) * padFrom;
          const y1 = from.y + (dy / len) * padFrom;
          const x2 = to.x - (dx / len) * padTo;
          const y2 = to.y - (dy / len) * padTo;
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const key = `${a.from}->${a.to}`;
          const sel = selected === `arc:${key}`;
          return (
            <g key={key} onClick={(e) => onArcClick(e, a.from, a.to)}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={sel ? '#c00' : '#333'}
                strokeWidth={sel ? 2.5 : 1.5}
                markerEnd="url(#arrow)"
              />
              <circle cx={mx} cy={my} r={10} fill="#fff" stroke="#999" />
              <text x={mx} y={my + 4} textAnchor="middle" fontSize="11">
                {a.weight}
              </text>
            </g>
          );
        })}

        {net.places.map((p) => (
          <g
            key={p.id}
            transform={`translate(${p.x ?? 0},${p.y ?? 0})`}
            onClick={(e) => onNodeClick(e, p.id)}
            onMouseDown={(e) => onMouseDown(e, p.id)}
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
            onMouseDown={(e) => onMouseDown(e, t.id)}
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
      </svg>

      <div className="props">
        {selectedPlace && (
          <>
            <label>
              Nom
              <input
                value={selectedPlace.name}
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
                onChange={(e) =>
                  onChange(setTokens(net, selectedPlace.id, Math.max(0, Math.floor(+e.target.value || 0))))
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
              onChange={(e) => onChange(renameNode(net, selectedTrans.id, e.target.value))}
            />
          </label>
        )}
        {selectedArc && (
          <label>
            Poids
            <input
              type="number"
              min={1}
              step={1}
              value={selectedArc.weight}
              onChange={(e) => {
                const w = Math.max(1, Math.floor(+e.target.value || 1));
                onChange(setArc(net, selectedArc.from, selectedArc.to, w));
              }}
            />
          </label>
        )}
        {!selectedPlace && !selectedTrans && !selectedArc && (
          <span className="muted">Selectionnez un element</span>
        )}
      </div>
    </div>
  );
}
