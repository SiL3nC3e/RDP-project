import { deleteNode } from '../net/ops';
import type { Net } from '../net/types';
import { uid } from '../net/types';
import type { Match, Rule } from './types';
import { nodeName } from './util';

function positiveEntries(m: Record<string, number> | undefined): [string, number][] {
  return Object.entries(m ?? {}).filter(([, w]) => w > 0);
}

/** Count transitions that use p as output (pre) / input (post). */
function outputCount(net: Net, pId: string): number {
  let n = 0;
  for (const t of net.transitions) {
    if ((net.pre[t.id]?.[pId] ?? 0) > 0) n++;
  }
  return n;
}

function inputCount(net: Net, pId: string): number {
  let n = 0;
  for (const t of net.transitions) {
    if ((net.post[t.id]?.[pId] ?? 0) > 0) n++;
  }
  return n;
}

/** R5 — fuse places in series via t (strict). */
export const r5: Rule = {
  id: 'R5',
  name: 'Fusion places serie',
  detect(net: Net): Match[] {
    const out: Match[] = [];
    for (const t of net.transitions) {
      const ins = positiveEntries(net.pre[t.id]);
      const outs = positiveEntries(net.post[t.id]);
      if (ins.length !== 1 || outs.length !== 1) continue;
      const [p1, wIn] = ins[0]!;
      const [p2, wOut] = outs[0]!;
      if (p1 === p2 || wIn !== 1 || wOut !== 1) continue;
      if (outputCount(net, p1) !== 1) continue; // t only output of p1
      if (inputCount(net, p2) !== 1) continue; // t only input of p2
      out.push({ tId: t.id, p1Id: p1, p2Id: p2 });
    }
    return out;
  },
  apply(net: Net, match: Match): Net {
    const p1 = net.places.find((p) => p.id === match.p1Id)!;
    const p2 = net.places.find((p) => p.id === match.p2Id)!;
    const newId = uid('p');
    const name = `${p1.name}_${p2.name}`;
    const tokens = p1.tokens + p2.tokens;
    const x =
      p1.x !== undefined && p2.x !== undefined ? (p1.x + p2.x) / 2 : p1.x ?? p2.x;
    const y =
      p1.y !== undefined && p2.y !== undefined ? (p1.y + p2.y) / 2 : p1.y ?? p2.y;

    // merge arcs onto newId, drop t / p1 / p2 after
    let next: Net = {
      ...net,
      places: [
        ...net.places,
        { id: newId, name, tokens, x, y },
      ],
      pre: { ...net.pre },
      post: { ...net.post },
    };

    for (const t of net.transitions) {
      if (t.id === match.tId) continue;
      const preW =
        (net.pre[t.id]?.[match.p1Id!] ?? 0) + (net.pre[t.id]?.[match.p2Id!] ?? 0);
      const postW =
        (net.post[t.id]?.[match.p1Id!] ?? 0) + (net.post[t.id]?.[match.p2Id!] ?? 0);
      if (preW > 0) {
        next = {
          ...next,
          pre: {
            ...next.pre,
            [t.id]: { ...(next.pre[t.id] ?? {}), [newId]: preW },
          },
        };
      }
      if (postW > 0) {
        next = {
          ...next,
          post: {
            ...next.post,
            [t.id]: { ...(next.post[t.id] ?? {}), [newId]: postW },
          },
        };
      }
    }

    next = deleteNode(next, match.tId!);
    next = deleteNode(next, match.p1Id!);
    next = deleteNode(next, match.p2Id!);
    return next;
  },
  describe(net: Net, match: Match): string {
    const a = nodeName(net, match.p1Id!);
    const b = nodeName(net, match.p2Id!);
    return `R5: fused ${a}+${b} via ${nodeName(net, match.tId!)} -> ${a}_${b}`;
  },
};
