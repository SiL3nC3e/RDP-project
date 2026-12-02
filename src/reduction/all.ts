import { r1 } from './r1';
import { r2 } from './r2';
import { r3 } from './r3';
import { r4 } from './r4';
import { r5 } from './r5';
import { r6 } from './r6';
import type { Rule } from './types';
import type { Net } from '../net/types';

/** Fixed-point order from brief */
export const reduceAllOrder: Rule[] = [r3, r6, r4, r2, r5, r1];

export type ReduceAllResult = {
  net: Net;
  /** nets before each applied step (for undo) */
  history: Net[];
  log: string[];
  hitLimit: boolean;
};

/** Apply first match per loop, restart order, max 1000 steps. */
export function reduceAll(net: Net, maxLoops = 1000): ReduceAllResult {
  let current = net;
  const history: Net[] = [];
  const log: string[] = [];
  let hitLimit = false;

  for (let i = 0; i < maxLoops; i++) {
    let applied = false;
    for (const rule of reduceAllOrder) {
      const m = rule.detect(current)[0];
      if (!m) continue;
      history.push(current);
      log.push(rule.describe(current, m));
      current = rule.apply(current, m);
      applied = true;
      break;
    }
    if (!applied) break;
    if (i === maxLoops - 1) hitLimit = true;
  }

  return { net: current, history, log, hitLimit };
}
