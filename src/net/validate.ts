import type { Net } from './types';

export function validateNet(net: Net): string[] {
  const errs: string[] = [];
  const names = [...net.places.map((p) => p.name), ...net.transitions.map((t) => t.name)];
  const seen = new Set<string>();
  for (const n of names) {
    if (!n.trim()) errs.push('Nom vide');
    else if (seen.has(n)) errs.push(`Nom duplique: ${n}`);
    seen.add(n);
  }
  for (const p of net.places) {
    if (!Number.isInteger(p.tokens) || p.tokens < 0)
      errs.push(`Jetons invalides: ${p.name}`);
  }
  for (const t of net.transitions) {
    for (const [pId, w] of Object.entries(net.pre[t.id] ?? {})) {
      if (!Number.isInteger(w) || w < 1) errs.push(`Poids Pre invalide: ${pId}->${t.name}`);
    }
    for (const [pId, w] of Object.entries(net.post[t.id] ?? {})) {
      if (!Number.isInteger(w) || w < 1) errs.push(`Poids Post invalide: ${t.name}->${pId}`);
    }
  }
  return [...new Set(errs)];
}
