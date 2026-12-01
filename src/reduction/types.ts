import type { Net } from '../net/types';

export type Match = Record<string, string>;

export type Rule = {
  id: string;
  name: string;
  detect: (net: Net) => Match[];
  apply: (net: Net, match: Match) => Net;
  /** French/caveman log line for UI */
  describe: (net: Net, match: Match) => string;
};
