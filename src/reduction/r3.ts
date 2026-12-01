import { deleteNode } from '../net/ops';
import type { Net } from '../net/types';
import type { Match, Rule } from './types';
import { nodeName, sameWeightMap } from './util';

/** R3 — identity transition: Pre[.][t] = Post[.][t] */
export const r3: Rule = {
  id: 'R3',
  name: 'Identite transition',
  detect(net: Net): Match[] {
    const out: Match[] = [];
    for (const t of net.transitions) {
      if (sameWeightMap(net.pre[t.id], net.post[t.id])) {
        out.push({ tId: t.id });
      }
    }
    return out;
  },
  apply(net: Net, match: Match): Net {
    return deleteNode(net, match.tId!);
  },
  describe(net: Net, match: Match): string {
    return `R3: removed ${nodeName(net, match.tId!)} (identity)`;
  },
};
