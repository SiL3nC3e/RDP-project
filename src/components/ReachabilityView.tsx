import { useMemo, useState } from 'react';
import type { Net } from '../net/types';
import { reach, type ReachResult } from '../net/reach';

type Props = { net: Net };

type Pos = { x: number; y: number };

function layout(result: ReachResult): Map<string, Pos> {
  const depth = new Map<string, number>();
  depth.set(result.m0Id, 0);
  const q = [result.m0Id];
  const adj = new Map<string, string[]>();
  for (const e of result.edges) {
    if (!adj.has(e.from)) adj.set(e.from, []);
    adj.get(e.from)!.push(e.to);
  }
  while (q.length) {
    const u = q.shift()!;
    const d = depth.get(u)!;
    for (const v of adj.get(u) ?? []) {
      if (!depth.has(v)) {
        depth.set(v, d + 1);
        q.push(v);
      }
    }
  }
  for (const s of result.states) {
    if (!depth.has(s.id)) depth.set(s.id, 0);
  }

  const layers = new Map<number, string[]>();
  for (const [id, d] of depth) {
    if (!layers.has(d)) layers.set(d, []);
    layers.get(d)!.push(id);
  }

  const pos = new Map<string, Pos>();
  const xGap = 140;
  const yGap = 70;
  const maxD = Math.max(0, ...depth.values());
  for (let d = 0; d <= maxD; d++) {
    const ids = layers.get(d) ?? [];
    const h = (ids.length - 1) * yGap;
    ids.forEach((id, i) => {
      pos.set(id, { x: 60 + d * xGap, y: 40 + (h > 0 ? (i * yGap) : 0) + Math.max(0, (200 - h) / 2) });
    });
  }
  return pos;
}

function labelMarking(m: number[], placeNames: string[]): string {
  return `(${m.map((n, i) => `${placeNames[i] ?? i}:${n}`).join(', ')})`;
}

export function ReachabilityView({ net }: Props) {
  const [cap, setCap] = useState(5000);
  const [result, setResult] = useState<ReachResult | null>(null);

  const placeNames = useMemo(() => net.places.map((p) => p.name), [net]);

  const run = () => {
    const c = Math.max(1, Math.floor(cap) || 5000);
    setResult(reach(net, c));
  };

  const pos = useMemo(() => (result ? layout(result) : null), [result]);

  const svgSize = useMemo(() => {
    if (!pos || pos.size === 0) return { w: 400, h: 300 };
    let maxX = 0;
    let maxY = 0;
    for (const p of pos.values()) {
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    return { w: maxX + 120, h: Math.max(300, maxY + 60) };
  }, [pos]);

  const deadlocks = result?.states.filter((s) => s.deadlock).length ?? 0;

  return (
    <div className="reach">
      <div className="bar reach-bar">
        <label>
          Cap etats{' '}
          <input
            type="number"
            min={1}
            value={cap}
            onChange={(e) => setCap(Number(e.target.value))}
            style={{ width: 80 }}
          />
        </label>
        <button type="button" onClick={run}>
          Calculer graphe d&apos;atteignabilite
        </button>
        {result && (
          <span className="reach-stats">
            Etats: {result.states.length} · Arcs: {result.edges.length} · Deadlocks:{' '}
            {deadlocks}
            {result.truncated && <strong className="warn"> — CAP ATTEINT</strong>}
          </span>
        )}
      </div>

      {result?.truncated && (
        <p className="warn-box">
          Attention: limite de {cap} etats atteinte. Graphe tronque (reseau peut etre non borne).
        </p>
      )}

      {!result && <p className="reach-hint">Cliquez Calculer pour lancer le BFS depuis M0.</p>}

      {result && pos && (
        <div className="reach-body">
          <div className="reach-graph">
            <svg width={svgSize.w} height={svgSize.h} className="reach-svg">
              <defs>
                <marker
                  id="reach-arrow"
                  viewBox="0 0 10 10"
                  refX={9}
                  refY={5}
                  markerWidth={7}
                  markerHeight={7}
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#444" />
                </marker>
              </defs>
              {result.edges.map((e, i) => {
                const a = pos.get(e.from)!;
                const b = pos.get(e.to)!;
                const midX = (a.x + b.x) / 2;
                const midY = (a.y + b.y) / 2 - 8;
                const same = e.from === e.to;
                if (same) {
                  return (
                    <g key={`${e.from}-${e.to}-${e.transitionId}-${i}`}>
                      <path
                        d={`M ${a.x + 20} ${a.y - 10} C ${a.x + 50} ${a.y - 45}, ${a.x + 50} ${a.y + 45}, ${a.x + 20} ${a.y + 10}`}
                        fill="none"
                        stroke="#444"
                        markerEnd="url(#reach-arrow)"
                      />
                      <text x={a.x + 52} y={a.y + 4} fontSize={11} fill="#1a5fb4">
                        {e.transitionName}
                      </text>
                    </g>
                  );
                }
                return (
                  <g key={`${e.from}-${e.to}-${e.transitionId}-${i}`}>
                    <line
                      x1={a.x + 28}
                      y1={a.y}
                      x2={b.x - 28}
                      y2={b.y}
                      stroke="#444"
                      markerEnd="url(#reach-arrow)"
                    />
                    <text x={midX} y={midY} fontSize={11} textAnchor="middle" fill="#1a5fb4">
                      {e.transitionName}
                    </text>
                  </g>
                );
              })}
              {result.states.map((s) => {
                const p = pos.get(s.id)!;
                const isM0 = s.id === result.m0Id;
                return (
                  <g key={s.id}>
                    <rect
                      x={p.x - 28}
                      y={p.y - 16}
                      width={56}
                      height={32}
                      rx={4}
                      fill={isM0 ? '#1a5fb4' : s.deadlock ? '#c01c28' : '#fff'}
                      stroke={isM0 ? '#0d3a6e' : '#333'}
                      strokeWidth={isM0 ? 2 : 1}
                    />
                    <text
                      x={p.x}
                      y={p.y + 4}
                      fontSize={10}
                      textAnchor="middle"
                      fill={isM0 || s.deadlock ? '#fff' : '#111'}
                    >
                      {s.id}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="reach-legend">
              Bleu = M0 · Rouge = deadlock · Arc label = transition tiree
            </p>
          </div>

          <div className="reach-table-wrap">
            <table className="reach-table">
              <thead>
                <tr>
                  <th>Id</th>
                  <th>Marquage</th>
                  <th>Deadlock</th>
                </tr>
              </thead>
              <tbody>
                {result.states.map((s) => (
                  <tr key={s.id} className={s.id === result.m0Id ? 'm0-row' : undefined}>
                    <td>{s.id}{s.id === result.m0Id ? ' (M0)' : ''}</td>
                    <td>{labelMarking(s.marking, placeNames)}</td>
                    <td>{s.deadlock ? 'oui' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
