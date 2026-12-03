import { useEffect, useMemo, useState } from 'react';
import { listArcs } from '../net/ops';
import { reach } from '../net/reach';
import type { Net } from '../net/types';
import { reduceAll, rules, type Rule } from '../reduction';

export type PreviewActions = {
  cancel: () => void;
  apply: () => void;
};

type Props = {
  net: Net;
  onApply: (net: Net) => void;
  /** draft when previewing, null when same as net */
  onPreviewChange?: (draft: Net | null) => void;
  bindActions?: (actions: PreviewActions) => void;
};

function cloneNet(n: Net): Net {
  return JSON.parse(JSON.stringify(n)) as Net;
}

function netKey(n: Net): string {
  return JSON.stringify(n);
}

type Counts = {
  places: number;
  transitions: number;
  arcs: number;
  states: number;
  edges: number;
  truncated: boolean;
};

function counts(n: Net, cap: number): Counts {
  const r = reach(n, cap);
  return {
    places: n.places.length,
    transitions: n.transitions.length,
    arcs: listArcs(n).length,
    states: r.states.length,
    edges: r.edges.length,
    truncated: r.truncated,
  };
}

function fmt(a: number, b: number): string {
  return a === b ? String(a) : `${a} -> ${b}`;
}

export function ReductionPanel({ net, onApply, onPreviewChange, bindActions }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => cloneNet(net));
  const [baseline, setBaseline] = useState(() => cloneNet(net));
  const [history, setHistory] = useState<Net[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [cap, setCap] = useState(50);

  // Rebase when Phase 1 net changes (edit / drag / load / apply).
  // Done DURING render (not in an effect) so there is no render where draft != net
  // -> no fake "Apercu reduit" flash while dragging.
  const [syncedNet, setSyncedNet] = useState(net);
  if (net !== syncedNet) {
    setSyncedNet(net);
    setDraft(cloneNet(net));
    setBaseline(cloneNet(net));
    setHistory([]);
    setLog([]);
  }

  const ready = rules.filter((r) => r.detect(draft).length > 0).length;
  const dirty = netKey(draft) !== netKey(net);
  const canUndo = history.length > 0;

  const before = useMemo(() => counts(baseline, Math.max(1, cap)), [baseline, cap]);
  const after = useMemo(() => counts(draft, Math.max(1, cap)), [draft, cap]);

  const reset = () => {
    setDraft(cloneNet(baseline));
    setHistory([]);
    setLog([]);
  };

  const doApply = () => {
    if (!dirty) return;
    onApply(cloneNet(draft));
  };

  useEffect(() => {
    onPreviewChange?.(dirty ? draft : null);
  }, [dirty, draft, onPreviewChange]);

  useEffect(() => {
    bindActions?.({ cancel: reset, apply: doApply });
  });

  const pushStep = (next: Net, line: string) => {
    setHistory((h) => [...h, draft]);
    setDraft(next);
    setLog((L) => [...L, line]);
  };

  const applyFirst = (rule: Rule) => {
    const m = rule.detect(draft)[0];
    if (!m) return;
    pushStep(rule.apply(draft, m), rule.describe(draft, m));
  };

  const doReduceAll = () => {
    const res = reduceAll(draft, 1000);
    if (res.log.length === 0) return;
    setHistory((h) => [...h, ...res.history]);
    setDraft(res.net);
    setLog((L) => {
      const next = [...L, ...res.log];
      if (res.hitLimit) next.push('Limite 1000 etapes atteinte');
      return next;
    });
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1]!;
    setHistory((h) => h.slice(0, -1));
    setDraft(prev);
    setLog((L) => L.slice(0, -1));
  };

  return (
    <div className={`reduce-panel${open ? '' : ' collapsed'}`}>
      <div className="reduce-bar">
        <button
          type="button"
          className="reduce-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          {open ? '▾' : '▸'} Reduction
          {!open && ready > 0 ? ` (${ready})` : ''}
          {!open && log.length > 0 ? ` · ${log.length}` : ''}
        </button>
        {open && (
          <>
            {rules.map((rule) => {
              const has = rule.detect(draft).length > 0;
              return (
                <button
                  key={rule.id}
                  type="button"
                  disabled={!has}
                  title={has ? 'Appliquer 1er match' : 'Aucun match'}
                  onClick={() => applyFirst(rule)}
                >
                  {rule.id} {rule.name}
                </button>
              );
            })}
            <span className="sep" />
            <button type="button" disabled={ready === 0} onClick={doReduceAll}>
              Reduire tout
            </button>
            <button type="button" disabled={!canUndo} onClick={undo}>
              Annuler
            </button>
            <button type="button" disabled={!dirty} onClick={doApply}>
              Appliquer au reseau
            </button>
          </>
        )}
      </div>
      {open && (
        <>
          <div className="reduce-stats">
            <label>
              Cap atteignabilite{' '}
              <input
                type="number"
                min={1}
                value={cap}
                onChange={(e) => setCap(Number(e.target.value) || 1)}
              />
            </label>
            <span>Places: {fmt(before.places, after.places)}</span>
            <span>Transitions: {fmt(before.transitions, after.transitions)}</span>
            <span>Arcs: {fmt(before.arcs, after.arcs)}</span>
            <span>
              Etats: {fmt(before.states, after.states)}
              {after.truncated || before.truncated ? ' (tronque)' : ''}
            </span>
            <span>Aretes: {fmt(before.edges, after.edges)}</span>
          </div>
          <div className="reduce-log">
            <div className="reduce-log-title">Journal</div>
            {log.length === 0 ? (
              <p className="reduce-log-empty">Aucune reduction encore.</p>
            ) : (
              <ul>
                {log.map((line, i) => (
                  <li key={`${i}-${line}`}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
