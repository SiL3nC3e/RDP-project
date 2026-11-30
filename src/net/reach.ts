import type { Net } from './types';

export type Marking = number[];

export type ReachState = {
  id: string;
  marking: Marking;
  deadlock: boolean;
};

export type ReachEdge = {
  from: string;
  to: string;
  transitionId: string;
  transitionName: string;
};

export type ReachResult = {
  states: ReachState[];
  edges: ReachEdge[];
  truncated: boolean;
  m0Id: string;
};

export function markingKey(m: Marking): string {
  return m.join(',');
}

export function initialMarking(net: Net): Marking {
  return net.places.map((p) => p.tokens);
}

export function enabledTransitions(net: Net, m: Marking): string[] {
  const placeIdx = new Map(net.places.map((p, i) => [p.id, i]));
  const out: string[] = [];
  for (const t of net.transitions) {
    let ok = true;
    for (const [pId, w] of Object.entries(net.pre[t.id] ?? {})) {
      if (w <= 0) continue;
      const i = placeIdx.get(pId);
      if (i === undefined || m[i]! < w) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(t.id);
  }
  return out;
}

export function fire(net: Net, m: Marking, tId: string): Marking | null {
  const placeIdx = new Map(net.places.map((p, i) => [p.id, i]));
  const next = m.slice();
  for (const [pId, w] of Object.entries(net.pre[tId] ?? {})) {
    if (w <= 0) continue;
    const i = placeIdx.get(pId);
    if (i === undefined || next[i]! < w) return null;
    next[i]! -= w;
  }
  for (const [pId, w] of Object.entries(net.post[tId] ?? {})) {
    if (w <= 0) continue;
    const i = placeIdx.get(pId);
    if (i === undefined) continue;
    next[i]! += w;
  }
  return next;
}

/** BFS reachability from M0. Cap stops unbounded nets. */
export function reach(net: Net, cap = 5000): ReachResult {
  const m0 = initialMarking(net);
  const m0Key = markingKey(m0);
  const tName = new Map(net.transitions.map((t) => [t.id, t.name]));

  const states: ReachState[] = [];
  const edges: ReachEdge[] = [];
  const seen = new Map<string, string>(); // key -> state id
  const byId = new Map<string, ReachState>();
  const queue: Marking[] = [];

  const m0Id = 's0';
  const s0: ReachState = { id: m0Id, marking: m0, deadlock: false };
  seen.set(m0Key, m0Id);
  byId.set(m0Id, s0);
  states.push(s0);
  queue.push(m0);

  let truncated = false;
  let nextId = 1;

  while (queue.length > 0) {
    const m = queue.shift()!;
    const fromId = seen.get(markingKey(m))!;
    const enabled = enabledTransitions(net, m);
    byId.get(fromId)!.deadlock = enabled.length === 0;

    for (const tId of enabled) {
      const m2 = fire(net, m, tId);
      if (!m2) continue;
      const k = markingKey(m2);
      let toId = seen.get(k);
      if (toId === undefined) {
        if (states.length >= cap) {
          truncated = true;
          continue;
        }
        toId = `s${nextId++}`;
        const st: ReachState = { id: toId, marking: m2, deadlock: false };
        seen.set(k, toId);
        byId.set(toId, st);
        states.push(st);
        queue.push(m2);
      }
      edges.push({
        from: fromId,
        to: toId,
        transitionId: tId,
        transitionName: tName.get(tId) ?? tId,
      });
    }
  }

  return { states, edges, truncated, m0Id };
}
