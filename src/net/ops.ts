import type { Net } from './types';
import { arcKey, uid } from './types';

const AUTO_CURVE = 40;

export function addPlace(net: Net, x = 100, y = 100): Net {
  const n = net.places.length + 1;
  const p = { id: uid('p'), name: `P${n}`, tokens: 0, x, y };
  return { ...net, places: [...net.places, p] };
}

export function addTransition(net: Net, x = 100, y = 100): Net {
  const n = net.transitions.length + 1;
  const t = { id: uid('t'), name: `t${n}`, x, y };
  return {
    ...net,
    transitions: [...net.transitions, t],
    pre: { ...net.pre, [t.id]: {} },
    post: { ...net.post, [t.id]: {} },
  };
}

export function setTokens(net: Net, placeId: string, tokens: number): Net {
  return {
    ...net,
    places: net.places.map((p) => (p.id === placeId ? { ...p, tokens } : p)),
  };
}

export function renameNode(net: Net, id: string, name: string): Net {
  return {
    ...net,
    places: net.places.map((p) => (p.id === id ? { ...p, name } : p)),
    transitions: net.transitions.map((t) => (t.id === id ? { ...t, name } : t)),
  };
}

export function moveNode(net: Net, id: string, x: number, y: number): Net {
  return {
    ...net,
    places: net.places.map((p) => (p.id === id ? { ...p, x, y } : p)),
    transitions: net.transitions.map((t) => (t.id === id ? { ...t, x, y } : t)),
  };
}

function hasArc(net: Net, fromId: string, toId: string): boolean {
  const fromPlace = net.places.some((p) => p.id === fromId);
  if (fromPlace) return (net.pre[toId]?.[fromId] ?? 0) > 0;
  return (net.post[fromId]?.[toId] ?? 0) > 0;
}

/** Auto-curve opposite sides when both directions exist and curve unset. */
function withAutoCurves(net: Net, fromId: string, toId: string): Net {
  if (!hasArc(net, fromId, toId) || !hasArc(net, toId, fromId)) return net;
  const curves = { ...(net.curves ?? {}) };
  const k1 = arcKey(fromId, toId);
  const k2 = arcKey(toId, fromId);
  let changed = false;
  if (curves[k1] === undefined) {
    curves[k1] = AUTO_CURVE;
    changed = true;
  }
  if (curves[k2] === undefined) {
    curves[k2] = -AUTO_CURVE;
    changed = true;
  }
  return changed ? { ...net, curves } : net;
}

/** Arc place->transition = Pre ; transition->place = Post */
export function setArc(
  net: Net,
  fromId: string,
  toId: string,
  weight: number,
): Net {
  const fromPlace = net.places.some((p) => p.id === fromId);
  const toTrans = net.transitions.some((t) => t.id === toId);
  const fromTrans = net.transitions.some((t) => t.id === fromId);
  const toPlace = net.places.some((p) => p.id === toId);

  if (fromPlace && toTrans) {
    const pre = { ...net.pre, [toId]: { ...(net.pre[toId] ?? {}) } };
    let curves = net.curves;
    if (weight <= 0) {
      delete pre[toId][fromId];
      if (curves) {
        curves = { ...curves };
        delete curves[arcKey(fromId, toId)];
      }
      return { ...net, pre, curves };
    }
    pre[toId][fromId] = weight;
    return withAutoCurves({ ...net, pre, curves }, fromId, toId);
  }
  if (fromTrans && toPlace) {
    const post = { ...net.post, [fromId]: { ...(net.post[fromId] ?? {}) } };
    let curves = net.curves;
    if (weight <= 0) {
      delete post[fromId][toId];
      if (curves) {
        curves = { ...curves };
        delete curves[arcKey(fromId, toId)];
      }
      return { ...net, post, curves };
    }
    post[fromId][toId] = weight;
    return withAutoCurves({ ...net, post, curves }, fromId, toId);
  }
  return net;
}

export function setCurve(net: Net, fromId: string, toId: string, curve: number): Net {
  const curves = { ...(net.curves ?? {}) };
  curves[arcKey(fromId, toId)] = curve;
  return { ...net, curves };
}

export function getCurve(net: Net, fromId: string, toId: string): number {
  const k = arcKey(fromId, toId);
  if (net.curves && Object.prototype.hasOwnProperty.call(net.curves, k))
    return net.curves[k]!;
  if (hasArc(net, fromId, toId) && hasArc(net, toId, fromId))
    return fromId < toId ? AUTO_CURVE : -AUTO_CURVE;
  return 0;
}

export function deleteNode(net: Net, id: string): Net {
  const places = net.places.filter((p) => p.id !== id);
  const transitions = net.transitions.filter((t) => t.id !== id);
  const pre: Net['pre'] = {};
  const post: Net['post'] = {};
  for (const t of transitions) {
    pre[t.id] = {};
    post[t.id] = {};
    for (const [pId, w] of Object.entries(net.pre[t.id] ?? {})) {
      if (pId !== id) pre[t.id][pId] = w;
    }
    for (const [pId, w] of Object.entries(net.post[t.id] ?? {})) {
      if (pId !== id) post[t.id][pId] = w;
    }
  }
  const curves: Record<string, number> = {};
  for (const [k, v] of Object.entries(net.curves ?? {})) {
    const [a, b] = k.split('->');
    if (a !== id && b !== id) curves[k] = v;
  }
  return { places, transitions, pre, post, curves };
}

export function deleteArc(net: Net, fromId: string, toId: string): Net {
  return setArc(net, fromId, toId, 0);
}

export function setPreWeight(net: Net, tId: string, pId: string, w: number): Net {
  const pre = { ...net.pre, [tId]: { ...(net.pre[tId] ?? {}) } };
  if (!Number.isFinite(w) || w <= 0) delete pre[tId][pId];
  else pre[tId][pId] = Math.floor(w);
  return { ...net, pre };
}

export function setPostWeight(net: Net, tId: string, pId: string, w: number): Net {
  const post = { ...net.post, [tId]: { ...(net.post[tId] ?? {}) } };
  if (!Number.isFinite(w) || w <= 0) delete post[tId][pId];
  else post[tId][pId] = Math.floor(w);
  return { ...net, post };
}

export type Arc = {
  from: string;
  to: string;
  weight: number;
  kind: 'pre' | 'post';
  curve: number;
};

export function listArcs(net: Net): Arc[] {
  const arcs: Arc[] = [];
  for (const t of net.transitions) {
    for (const [pId, w] of Object.entries(net.pre[t.id] ?? {})) {
      if (w > 0)
        arcs.push({
          from: pId,
          to: t.id,
          weight: w,
          kind: 'pre',
          curve: getCurve(net, pId, t.id),
        });
    }
    for (const [pId, w] of Object.entries(net.post[t.id] ?? {})) {
      if (w > 0)
        arcs.push({
          from: t.id,
          to: pId,
          weight: w,
          kind: 'post',
          curve: getCurve(net, t.id, pId),
        });
    }
  }
  return arcs;
}
