import type { Net } from '../net/types';
import {
  addPlace,
  addTransition,
  deleteNode,
  setPostWeight,
  setPreWeight,
  setTokens,
  renameNode,
} from '../net/ops';

type Props = {
  net: Net;
  onChange: (net: Net) => void;
};

function cell(map: Record<string, number> | undefined, pId: string): number {
  return map?.[pId] ?? 0;
}

export function MatrixEditor({ net, onChange }: Props) {
  const { places, transitions } = net;

  return (
    <div className="matrix">
      <div className="matrix-actions">
        <button type="button" onClick={() => onChange(addPlace(net, 80 + places.length * 60, 200))}>
          + Place
        </button>
        <button
          type="button"
          onClick={() => onChange(addTransition(net, 80 + transitions.length * 60, 280))}
        >
          + Transition
        </button>
      </div>

      <h3>M0 (marquage initial)</h3>
      <table>
        <thead>
          <tr>
            {places.map((p) => (
              <th key={p.id}>
                <input
                  className="name-input"
                  value={p.name}
                  onChange={(e) => onChange(renameNode(net, p.id, e.target.value))}
                />
                <button type="button" className="tiny" onClick={() => onChange(deleteNode(net, p.id))}>
                  ×
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {places.map((p) => (
              <td key={p.id}>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={p.tokens}
                  onChange={(e) =>
                    onChange(setTokens(net, p.id, Math.max(0, Math.floor(+e.target.value || 0))))
                  }
                />
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      <h3>Pre (p → t)</h3>
      <WeightTable
        net={net}
        kind="pre"
        onWeight={(tId, pId, w) => onChange(setPreWeight(net, tId, pId, w))}
        onRenameT={(id, name) => onChange(renameNode(net, id, name))}
        onDeleteT={(id) => onChange(deleteNode(net, id))}
      />

      <h3>Post (t → p)</h3>
      <WeightTable
        net={net}
        kind="post"
        onWeight={(tId, pId, w) => onChange(setPostWeight(net, tId, pId, w))}
        onRenameT={(id, name) => onChange(renameNode(net, id, name))}
        onDeleteT={(id) => onChange(deleteNode(net, id))}
      />

      <h3>C = Post − Pre</h3>
      <table>
        <thead>
          <tr>
            <th></th>
            {places.map((p) => (
              <th key={p.id}>{p.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {transitions.map((t) => (
            <tr key={t.id}>
              <th>{t.name}</th>
              {places.map((p) => {
                const v = cell(net.post[t.id], p.id) - cell(net.pre[t.id], p.id);
                return <td key={p.id}>{v}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WeightTable({
  net,
  kind,
  onWeight,
  onRenameT,
  onDeleteT,
}: {
  net: Net;
  kind: 'pre' | 'post';
  onWeight: (tId: string, pId: string, w: number) => void;
  onRenameT: (id: string, name: string) => void;
  onDeleteT: (id: string) => void;
}) {
  const map = kind === 'pre' ? net.pre : net.post;
  return (
    <table>
      <thead>
        <tr>
          <th></th>
          {net.places.map((p) => (
            <th key={p.id}>{p.name}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {net.transitions.map((t) => (
          <tr key={t.id}>
            <th>
              <input
                className="name-input"
                value={t.name}
                onChange={(e) => onRenameT(t.id, e.target.value)}
              />
              <button type="button" className="tiny" onClick={() => onDeleteT(t.id)}>
                ×
              </button>
            </th>
            {net.places.map((p) => (
              <td key={p.id}>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={cell(map[t.id], p.id)}
                  onChange={(e) => onWeight(t.id, p.id, +e.target.value || 0)}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
