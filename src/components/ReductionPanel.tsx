import { useState } from 'react';
import { rules, type Rule } from '../reduction';
import type { Net } from '../net/types';

type Props = {
  net: Net;
  onChange: (net: Net) => void;
  log: string[];
  onLog: (line: string) => void;
};

export function ReductionPanel({ net, onChange, log, onLog }: Props) {
  const [open, setOpen] = useState(false);

  const applyFirst = (rule: Rule) => {
    const matches = rule.detect(net);
    const m = matches[0];
    if (!m) return;
    onLog(rule.describe(net, m));
    onChange(rule.apply(net, m));
  };

  const ready = rules.filter((r) => r.detect(net).length > 0).length;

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
        {open &&
          rules.map((rule) => {
            const has = rule.detect(net).length > 0;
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
      </div>
      {open && (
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
      )}
    </div>
  );
}
