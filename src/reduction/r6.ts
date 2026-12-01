import { deleteNode } from '../net/ops';
import type { Net } from '../net/types';
import type { Match, Rule } from './types';
import { nodeName } from './util';

type Conn = { tId: string; pre: number; post: number };

function placeConns(net: Net, pId: string): Conn[] {
  const out: Conn[] = [];
  for (const t of net.transitions) {
    const pre = net.pre[t.id]?.[pId] ?? 0;
    const post = net.post[t.id]?.[pId] ?? 0;
    if (pre > 0 || post > 0) out.push({ tId: t.id, pre, post });
  }
  return out;
}

/** R6 — identity place: only self-loop on one t, equal weights, M0 >= w */
export const r6: Rule = {
  id: 'R6',
  name: 'Identite place',
  detect(net: Net): Match[] {
    const out: Match[] = [];
    for (const p of net.places) {
      const conns = placeConns(net, p.id);
      if (conns.length !== 1) continue;
      const c = conns[0]!;
      if (c.pre <= 0 || c.pre !== c.post) continue;
      if (p.tokens < c.pre) continue;
      out.push({ pId: p.id, tId: c.tId });
    }
    return out;
  },
  apply(net: Net, match: Match): Net {
    return deleteNode(net, match.pId!);
  },
  describe(net: Net, match: Match): string {
    return `R6: removed ${nodeName(net, match.pId!)} (identity place)`;
  },
};
