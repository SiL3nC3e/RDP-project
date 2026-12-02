import type { Net } from './types';
import { exampleNet } from './example';

export type ExampleItem = {
  id: string;
  name: string;
  build: () => Net;
};

/** R1: place milieu substituable tA → Pmid → tB */
function demoR1(): Net {
  return {
    places: [
      { id: 'pA', name: 'PA', tokens: 1, x: 80, y: 120 },
      { id: 'pM', name: 'Pmid', tokens: 0, x: 260, y: 120 },
      { id: 'pB', name: 'PB', tokens: 0, x: 440, y: 120 },
    ],
    transitions: [
      { id: 'tA', name: 'tA', x: 170, y: 120 },
      { id: 'tB', name: 'tB', x: 350, y: 120 },
    ],
    pre: { tA: { pA: 1 }, tB: { pM: 1 } },
    post: { tA: { pM: 1 }, tB: { pB: 1 } },
  };
}

/** R2: deux places paralleles identiques */
function demoR2(): Net {
  return {
    places: [
      { id: 'pIn', name: 'Pin', tokens: 1, x: 80, y: 140 },
      { id: 'p1', name: 'P1', tokens: 0, x: 260, y: 80 },
      { id: 'p2', name: 'P2', tokens: 0, x: 260, y: 200 },
      { id: 'pOut', name: 'Pout', tokens: 0, x: 440, y: 140 },
    ],
    transitions: [
      { id: 'tIn', name: 'tIn', x: 170, y: 140 },
      { id: 'tOut', name: 'tOut', x: 350, y: 140 },
    ],
    pre: {
      tIn: { pIn: 1 },
      tOut: { p1: 1, p2: 1 },
    },
    post: {
      tIn: { p1: 1, p2: 1 },
      tOut: { pOut: 1 },
    },
  };
}

/** R3: transition identite (boucle Pre=Post) */
function demoR3(): Net {
  return {
    places: [
      { id: 'p0', name: 'P0', tokens: 1, x: 120, y: 120 },
      { id: 'p1', name: 'P1', tokens: 0, x: 320, y: 120 },
    ],
    transitions: [
      { id: 'tid', name: 'tid', x: 120, y: 220 },
      { id: 't0', name: 't0', x: 220, y: 120 },
    ],
    pre: { tid: { p0: 1 }, t0: { p0: 1 } },
    post: { tid: { p0: 1 }, t0: { p1: 1 } },
    curves: { 'p0->tid': 40, 'tid->p0': -40 },
  };
}

/** R4: deux transitions identiques */
function demoR4(): Net {
  return {
    places: [
      { id: 'p0', name: 'P0', tokens: 1, x: 100, y: 140 },
      { id: 'p1', name: 'P1', tokens: 0, x: 340, y: 140 },
    ],
    transitions: [
      { id: 't1', name: 't1', x: 220, y: 80 },
      { id: 't2', name: 't2', x: 220, y: 200 },
    ],
    pre: { t1: { p0: 1 }, t2: { p0: 1 } },
    post: { t1: { p1: 1 }, t2: { p1: 1 } },
  };
}

/** R5: fusion places en serie p1 -t- p2 */
function demoR5(): Net {
  return {
    places: [
      { id: 'p1', name: 'P1', tokens: 1, x: 100, y: 120 },
      { id: 'p2', name: 'P2', tokens: 0, x: 300, y: 120 },
      { id: 'p3', name: 'P3', tokens: 0, x: 480, y: 120 },
    ],
    transitions: [
      { id: 'tFus', name: 'tFus', x: 200, y: 120 },
      { id: 'tOut', name: 'tOut', x: 390, y: 120 },
    ],
    pre: { tFus: { p1: 1 }, tOut: { p2: 1 } },
    post: { tFus: { p2: 1 }, tOut: { p3: 1 } },
  };
}

/** R6: place identite (boucle seule, M0 >= poids) */
function demoR6(): Net {
  return {
    places: [
      { id: 'pLoop', name: 'Ploop', tokens: 1, x: 120, y: 200 },
      { id: 'p0', name: 'P0', tokens: 1, x: 120, y: 80 },
      { id: 'p1', name: 'P1', tokens: 0, x: 320, y: 80 },
    ],
    transitions: [
      { id: 'tMain', name: 'tMain', x: 120, y: 140 },
      { id: 't0', name: 't0', x: 220, y: 80 },
    ],
    pre: { tMain: { pLoop: 1 }, t0: { p0: 1 } },
    post: { tMain: { pLoop: 1 }, t0: { p1: 1 } },
    curves: { 'pLoop->tMain': 36, 'tMain->pLoop': -36 },
  };
}

/**
 * Longue chaine: beaucoup d'etats, R5/R1 reduisent fort.
 * n places intermediaires → n+1 etats, puis ~1–2 apres reduction.
 */
function demoBig(): Net {
  const n = 55; // 56 etats (jeton avance place par place)
  const places: Net['places'] = [];
  const transitions: Net['transitions'] = [];
  const pre: Net['pre'] = {};
  const post: Net['post'] = {};

  for (let i = 0; i <= n; i++) {
    places.push({
      id: `p${i}`,
      name: `P${i}`,
      tokens: i === 0 ? 1 : 0,
      x: 60 + (i % 12) * 70,
      y: 80 + Math.floor(i / 12) * 90,
    });
  }
  for (let i = 0; i < n; i++) {
    const tid = `t${i}`;
    transitions.push({
      id: tid,
      name: `t${i}`,
      x: 95 + (i % 12) * 70,
      y: 80 + Math.floor(i / 12) * 90,
    });
    pre[tid] = { [`p${i}`]: 1 };
    post[tid] = { [`p${i + 1}`]: 1 };
  }

  return { places, transitions, pre, post };
}

export const EXAMPLES: ExampleItem[] = [
  { id: 'base', name: 'Reseau de base', build: exampleNet },
  { id: 'r1', name: 'Demo R1 — place substituable', build: demoR1 },
  { id: 'r2', name: 'Demo R2 — places identiques', build: demoR2 },
  { id: 'r3', name: 'Demo R3 — transition identite', build: demoR3 },
  { id: 'r4', name: 'Demo R4 — transitions identiques', build: demoR4 },
  { id: 'r5', name: 'Demo R5 — fusion places serie', build: demoR5 },
  { id: 'r6', name: 'Demo R6 — place identite', build: demoR6 },
  { id: 'big', name: 'Demo reduction massive (chaine)', build: demoBig },
];
