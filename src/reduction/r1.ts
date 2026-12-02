import { deleteNode } from '../net/ops';
import type { Net } from '../net/types';
import { uid } from '../net/types';
import type { Match, Rule } from './types';
import { nodeName } from './util';

function producers(net: Net, pId: string): { tId: string; w: number }[] {
  const out: { tId: string; w: number }[] = [];
  for (const t of net.transitions) {
    const w = net.post[t.id]?.[pId] ?? 0;
    if (w > 0) out.push({ tId: t.id, w });
  }
  return out;
}

function consumers(net: Net, pId: string): { tId: string; w: number }[] {
  const out: { tId: string; w: number }[] = [];
  for (const t of net.transitions) {
    const w = net.pre[t.id]?.[pId] ?? 0;
    if (w > 0) out.push({ tId: t.id, w });
  }
  return out;
}

function positivePre(net: Net, tId: string): [string, number][] {
  return Object.entries(net.pre[tId] ?? {}).filter(([, w]) => w > 0);
}

/** R1 — place substituable: fuse t1 → p → t2 into t12 */
export const r1: Rule = {
  id: 'R1',
  name: 'Place substituable',
  detect(net: Net): Match[] {
    const out: Match[] = [];
    for (const p of net.places) {
      if (p.tokens !== 0) continue;
      const ins = producers(net, p.id);
      const outs = consumers(net, p.id);
      if (ins.length !== 1 || outs.length !== 1) continue;
      const t1 = ins[0]!;
      const t2 = outs[0]!;
      if (t1.tId === t2.tId) continue;
      if (t1.w !== t2.w) continue;
      // t2 has no other input place
      const t2Ins = positivePre(net, t2.tId);
      if (t2Ins.length !== 1 || t2Ins[0]![0] !== p.id) continue;
      out.push({ pId: p.id, t1Id: t1.tId, t2Id: t2.tId });
    }
    return out;
  },
  apply(net: Net, match: Match): Net {
    const t1 = net.transitions.find((t) => t.id === match.t1Id)!;
    const t2 = net.transitions.find((t) => t.id === match.t2Id)!;
    const newId = uid('t');
    const name = `${t1.name}_${t2.name}`;
    const x =
      t1.x !== undefined && t2.x !== undefined ? (t1.x + t2.x) / 2 : t1.x ?? t2.x;
    const y =
      t1.y !== undefined && t2.y !== undefined ? (t1.y + t2.y) / 2 : t1.y ?? t2.y;

    // inputs = pre of t1
    const pre: Record<string, number> = { ...(net.pre[t1.id] ?? {}) };

    // outputs = post of t1 (minus p) + post of t2 (add weights)
    const post: Record<string, number> = {};
    for (const [pId, w] of Object.entries(net.post[t1.id] ?? {})) {
      if (pId === match.pId || w <= 0) continue;
      post[pId] = (post[pId] ?? 0) + w;
    }
    for (const [pId, w] of Object.entries(net.post[t2.id] ?? {})) {
      if (w <= 0) continue;
      post[pId] = (post[pId] ?? 0) + w;
    }

    let next: Net = {
      ...net,
      transitions: [...net.transitions, { id: newId, name, x, y }],
      pre: { ...net.pre, [newId]: pre },
      post: { ...net.post, [newId]: post },
    };

    next = deleteNode(next, match.pId!);
    next = deleteNode(next, match.t1Id!);
    next = deleteNode(next, match.t2Id!);
    return next;
  },
  describe(net: Net, match: Match): string {
    const t1 = nodeName(net, match.t1Id!);
    const t2 = nodeName(net, match.t2Id!);
    return `R1: fused ${t1}+${t2} via ${nodeName(net, match.pId!)} -> ${t1}_${t2}`;
  },
};
