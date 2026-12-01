import type { Net } from '../net/types';

/** Compare Pre/Post weight maps (missing = 0). */
export function sameWeightMap(
  a: Record<string, number> | undefined,
  b: Record<string, number> | undefined,
): boolean {
  const aa = a ?? {};
  const bb = b ?? {};
  const keys = new Set([...Object.keys(aa), ...Object.keys(bb)]);
  for (const k of keys) {
    if ((aa[k] ?? 0) !== (bb[k] ?? 0)) return false;
  }
  return true;
}

export function nodeName(net: Net, id: string): string {
  return (
    net.places.find((p) => p.id === id)?.name ??
    net.transitions.find((t) => t.id === id)?.name ??
    id
  );
}
