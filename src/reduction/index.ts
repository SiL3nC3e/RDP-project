import { r1 } from './r1';
import { r2 } from './r2';
import { r3 } from './r3';
import { r4 } from './r4';
import { r5 } from './r5';
import { r6 } from './r6';
import type { Rule } from './types';

export type { Match, Rule } from './types';
export type { ReduceAllResult } from './all';
export { reduceAll, reduceAllOrder } from './all';
export { r1, r2, r3, r4, r5, r6 };

/** UI buttons order */
export const rules: Rule[] = [r1, r2, r3, r4, r5, r6];
