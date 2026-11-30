import type { Net } from './types';
import { uid } from './types';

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
    if (weight <= 0) delete pre[toId][fromId];
    else pre[toId][fromId] = weight;
    return { ...net, pre };
  }
  if (fromTrans && toPlace) {
    const post = { ...net.post, [fromId]: { ...(net.post[fromId] ?? {}) } };
    if (weight <= 0) delete post[fromId][toId];
    else post[fromId][toId] = weight;
    return { ...net, post };
  }
  return net; // invalid arc type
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
  return { places, transitions, pre, post };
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

export type Arc = { from: string; to: string; weight: number; kind: 'pre' | 'post' };

export function listArcs(net: Net): Arc[] {
  const arcs: Arc[] = [];
  for (const t of net.transitions) {
    for (const [pId, w] of Object.entries(net.pre[t.id] ?? {})) {
      if (w > 0) arcs.push({ from: pId, to: t.id, weight: w, kind: 'pre' });
    }
    for (const [pId, w] of Object.entries(net.post[t.id] ?? {})) {
      if (w > 0) arcs.push({ from: t.id, to: pId, weight: w, kind: 'post' });
    }
  }
  return arcs;
}
