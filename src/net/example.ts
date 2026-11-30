import type { Net } from './types';

/** Petit reseau borne: P0 --t0--> P1 --t1--> P2 ; M0 = (1,0,0) */
export function exampleNet(): Net {
  return {
    places: [
      { id: 'p0', name: 'P0', tokens: 1, x: 80, y: 120 },
      { id: 'p1', name: 'P1', tokens: 0, x: 240, y: 120 },
      { id: 'p2', name: 'P2', tokens: 0, x: 400, y: 120 },
    ],
    transitions: [
      { id: 't0', name: 't0', x: 160, y: 120 },
      { id: 't1', name: 't1', x: 320, y: 120 },
    ],
    pre: {
      t0: { p0: 1 },
      t1: { p1: 1 },
    },
    post: {
      t0: { p1: 1 },
      t1: { p2: 1 },
    },
  };
}
