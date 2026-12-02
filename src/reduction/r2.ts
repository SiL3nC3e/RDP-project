import { deleteNode } from '../net/ops';
import type { Net } from '../net/types';
import type { Match, Rule } from './types';
import { nodeName, sameWeightMap } from './util';

/** Inputs: post[t][p]; outputs: pre[t][p] */
function placeIn(net: Net, pId: string): Record<string, number> {
  const m: Record<string, number> = {};
  for (const t of net.transitions) {
    const w = net.post[t.id]?.[pId] ?? 0;
    if (w > 0) m[t.id] = w;
  }
  return m;
}

function placeOut(net: Net, pId: string): Record<string, number> {
  const m: Record<string, number> = {};
  for (const t of net.transitions) {
    const w = net.pre[t.id]?.[pId] ?? 0;
    if (w > 0) m[t.id] = w;
  }
  return m;
}

function identicalPlaces(net: Net, a: string, b: string): boolean {
  const pa = net.places.find((p) => p.id === a)!;
  const pb = net.places.find((p) => p.id === b)!;
  return (
    pa.tokens === pb.tokens &&
    sameWeightMap(placeIn(net, a), placeIn(net, b)) &&
    sameWeightMap(placeOut(net, a), placeOut(net, b))
  );
}

/** R2 — identical places: same in/out arcs + M0 → delete duplicate */
export const r2: Rule = {
  id: 'R2',
  name: 'Places identiques',
  detect(net: Net): Match[] {
    const out: Match[] = [];
    const ps = net.places;
    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        if (identicalPlaces(net, ps[i]!.id, ps[j]!.id)) {
          out.push({ keepId: ps[i]!.id, removeId: ps[j]!.id });
        }
      }
    }
    return out;
  },
  apply(net: Net, match: Match): Net {
    return deleteNode(net, match.removeId!);
  },
  describe(net: Net, match: Match): string {
    return `R2: removed ${nodeName(net, match.removeId!)} (dup of ${nodeName(net, match.keepId!)})`;
  },
};
