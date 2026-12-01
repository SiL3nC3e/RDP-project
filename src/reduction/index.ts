import { r3 } from './r3';
import { r4 } from './r4';
import { r6 } from './r6';
import type { Rule } from './types';

export type { Match, Rule } from './types';
export { r3, r4, r6 };

/** Phase 3A: R3, R4, R6 only */
export const rules: Rule[] = [r3, r4, r6];
