import { deleteNode } from '../net/ops';
import type { Net } from '../net/types';
import type { Match, Rule } from './types';
import { nodeName, sameWeightMap } from './util';

function sameTransition(net: Net, a: string, b: string): boolean {
  return (
    sameWeightMap(net.pre[a], net.pre[b]) &&
    sameWeightMap(net.post[a], net.post[b])
  );
}

/** R4 — identical transitions: same Pre+Post → delete duplicate */
export const r4: Rule = {
  id: 'R4',
  name: 'Transitions identiques',
  detect(net: Net): Match[] {
    const out: Match[] = [];
    const ts = net.transitions;
    for (let i = 0; i < ts.length; i++) {
      for (let j = i + 1; j < ts.length; j++) {
        if (sameTransition(net, ts[i]!.id, ts[j]!.id)) {
          out.push({ keepId: ts[i]!.id, removeId: ts[j]!.id });
        }
      }
    }
    return out;
  },
  apply(net: Net, match: Match): Net {
    return deleteNode(net, match.removeId!);
  },
  describe(net: Net, match: Match): string {
    return `R4: removed ${nodeName(net, match.removeId!)} (dup of ${nodeName(net, match.keepId!)})`;
  },
};
