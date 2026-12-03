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
 * Demo mixte: fork-join, 2 branches (poids 1 et poids 2), les 6 regles se declenchent.
 * Avant: 28 places, 111 etats. Apres "Reduire tout": 3 places, 2 transitions, 2 etats.
 */
function demoMixte(): Net {
  const places: Net['places'] = [];
  const transitions: Net['transitions'] = [];
  const pre: Net['pre'] = {};
  const post: Net['post'] = {};
  const curves: Record<string, number> = {};

  const P = (id: string, tokens: number, x: number, y: number) =>
    places.push({ id, name: id, tokens, x, y });
  const T = (id: string, x: number, y: number) => {
    transitions.push({ id, name: id, x, y });
    pre[id] = {};
    post[id] = {};
  };
  const pt = (p: string, t: string, w = 1) => (pre[t]![p] = w);
  const tp = (t: string, p: string, w = 1) => (post[t]![p] = w);
  /** boucle place <-> transition (poids w), courbes pour voir les 2 fleches */
  const loop = (p: string, t: string, w = 1) => {
    pt(p, t, w);
    tp(t, p, w);
    curves[`${p}->${t}`] = 30;
    curves[`${t}->${p}`] = -30;
  };

  const X0 = 190;
  const STEP = 96;
  const px = (k: number) => X0 + k * STEP;
  const tx = (k: number) => px(k) + STEP / 2;
  const YA = 100; // branche A (poids 1)
  const YB = 320; // branche B (poids 2)
  const YM = 210; // fork / join

  // coeur fork-join
  P('S', 1, 50, YM);
  T('tfork', 110, YM);
  T('tjoin', px(10) + 100, YM);
  pt('S', 'tfork');
  tp('tjoin', 'S');
  curves['tjoin->S'] = -480;

  // ---- branche A: 11 positions, poids 1 ----
  const nA = 11;
  const dupK = 4; // R2: paire de places identiques
  for (let k = 0; k < nA; k++) {
    if (k === dupK) {
      P('A4a', 0, px(k), YA - 28);
      P('A4b', 0, px(k), YA + 28);
    } else {
      P(`A${k}`, 0, px(k), YA);
    }
  }
  const aIds = (k: number) => (k === dupK ? ['A4a', 'A4b'] : [`A${k}`]);
  tp('tfork', 'A0');
  // R4: transitions doublons entre A0 et A1
  T('tA0', tx(0), YA - 32);
  T('tA0dup', tx(0), YA + 32);
  for (const t of ['tA0', 'tA0dup']) {
    pt('A0', t);
    tp(t, 'A1');
  }
  for (let k = 1; k < nA - 1; k++) {
    const t = `tA${k}`;
    T(t, tx(k), YA);
    for (const p of aIds(k)) pt(p, t);
    for (const p of aIds(k + 1)) tp(t, p);
  }
  pt(`A${nA - 1}`, 'tjoin');
  // R3: transition identite sur A1
  T('tidA', px(1), YA + 70);
  loop('A1', 'tidA');
  // R6: places identite sur tA1 et tA6
  P('loopA1', 1, tx(1), YA - 65);
  loop('loopA1', 'tA1');
  P('loopA2', 1, tx(6), YA - 65);
  loop('loopA2', 'tA6');

  // ---- branche B: 10 positions, poids 2 ----
  const nB = 10;
  const grpK = 2; // R2: groupe de 3 places identiques
  for (let k = 0; k < nB; k++) {
    if (k === grpK) {
      P('B2a', 0, px(k), YB - 50);
      P('B2b', 0, px(k), YB);
      P('B2c', 0, px(k), YB + 50);
    } else {
      P(`B${k}`, 0, px(k), YB);
    }
  }
  const bIds = (k: number) => (k === grpK ? ['B2a', 'B2b', 'B2c'] : [`B${k}`]);
  tp('tfork', 'B0', 2);
  for (let k = 0; k < nB - 1; k++) {
    const t = `tB${k}`;
    T(t, tx(k), YB);
    for (const p of bIds(k)) pt(p, t, 2);
    for (const p of bIds(k + 1)) tp(t, p, 2);
  }
  pt(`B${nB - 1}`, 'tjoin', 2);
  // R6: place identite sur tB4
  P('loopB', 1, tx(4), YB + 70);
  loop('loopB', 'tB4');
  // R3: transition identite sur B6 (poids 2)
  T('tidB', px(6), YB + 70);
  loop('B6', 'tidB', 2);

  return { places, transitions, pre, post, curves };
}

export const EXAMPLES: ExampleItem[] = [
  { id: 'base', name: 'Reseau de base', build: exampleNet },
  { id: 'r1', name: 'Demo R1 — place substituable', build: demoR1 },
  { id: 'r2', name: 'Demo R2 — places identiques', build: demoR2 },
  { id: 'r3', name: 'Demo R3 — transition identite', build: demoR3 },
  { id: 'r4', name: 'Demo R4 — transitions identiques', build: demoR4 },
  { id: 'r5', name: 'Demo R5 — fusion places serie', build: demoR5 },
  { id: 'r6', name: 'Demo R6 — place identite', build: demoR6 },
  { id: 'mixte', name: 'Demo reduction mixte', build: demoMixte },
];
