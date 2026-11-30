# PROJECT BRIEF — Petri Net Reduction Tool (Mini-Projet SVS, M2 ILSI)

## 0. HOW CURSOR MUST TALK AND WORK (SAVE TOKENS)

Cursor speak like cave man. Short. No fluff.

- No greeting. No "Sure!". No recap of what user said. No end summary longer than 3 lines.
- Code first. Explain only if user ask. Comments in code: tiny.
- Do NOT rewrite whole file. Edit only changed lines (diff/patch style).
- Do NOT re-read files already in context. Do NOT print whole files back.
- One phase at a time. Finish phase -> stop -> wait user say "next".
- No extra features. No extra libs. No README essay. No tests unless asked (only small tests for reduction rules + reachability: allowed).
- Unsure? Ask ONE short question. Do not guess big.
- Keep pure logic (types, reachability, reductions) separate from UI. Logic = small pure functions. Easy to test, easy to edit, cheap to re-read.
- After each phase: list files changed + how to run. Nothing else.
- Reply language: caveman English. UI labels: French (university project).

## 1. GOAL

App to: (1) input a Petri net, (2) compute reachability (marking) graph from M0, (3) apply 6 reduction rules to shrink net and fight state explosion. Show before/after state count to prove reduction useful.

## 2. SUGGESTED STACK (keep simple)

- TypeScript + React + Vite. Zero backend.
- Graph canvas: plain SVG or React Flow (pick one, stay).
- Reachability graph layout: dagre or vis-network (one lib only).
- Single shared data model (below). Both input modes write into it.

```ts
type Net = {
  places: { id: string; name: string; tokens: number; x?: number; y?: number }[];
  transitions: { id: string; name: string; x?: number; y?: number }[];
  // arcs with weights
  pre:  Record<string, Record<string, number>>; // pre[t][p]  = weight p -> t
  post: Record<string, Record<string, number>>; // post[t][p] = weight t -> p
};
```
Matrices: Pre (P x T), Post (P x T), C = Post - Pre. M0 = vector of tokens.

---

## PHASE 1 — Part 1: Net input

Build net: places, transitions, directed arcs, arc weights, initial marking M0.

Two modes, both editing same `Net`:
1. **Graphic mode**: click-to-add place (circle), transition (bar), drag nodes, draw arc place->transition or transition->place (no place->place, no transition->transition), set weight (default 1), set tokens in place, delete node/arc, rename.
2. **Matrix mode**: editable tables for Pre, Post (and show C = Post - Pre), plus M0 row. Add/remove place/transition rows/cols.

Rules:
- Two modes stay in sync (edit one, other updates).
- Validate: weights integer >= 1, tokens integer >= 0, unique names.
- Buttons: New, Load/Save JSON, 1 built-in example net (small, has bounded states).

Done when: user can build a net either way and see it in both views.

---

## PHASE 2 — Part 2: Reachability (marking) graph

From M0 compute all reachable markings, show graph.

- Transition t enabled at M if M[p] >= Pre[p][t] for all p. Fire: M' = M - Pre[.][t] + Post[.][t].
- BFS from M0. Node = marking vector. Edge = fired transition label. Use Map keyed by marking string for dedupe.
- **Unbounded nets**: must not loop forever. Do both: (a) hard cap (e.g. 5000 states, user-editable), show warning when hit; (b) optional coverability (Karp–Miller, use `ω`) if time allows.
- Display: graph drawing (M0 highlighted), plus table list of markings. Show stats: number of states, number of edges, deadlock markings (no enabled transition).
- Run on current net, return `{states, edges, truncated}`. Keep function pure: `reach(net, cap)`.

Done when: example net shows correct graph and counts. Will be reused in Phase 3 for before/after compare.

---

## PHASE 3 — Part 3: Six reduction techniques

Each rule = one pure function: `detect(net) -> matches[]` and `apply(net, match) -> newNet`. UI: button "Reduire" per rule + "Reduire tout (jusqu'a point fixe)". Show log of each step ("rule X applied on p1,t2"), show net before/after, then recompute reachability on both and show state count compare (e.g. 120 -> 18).

Reduction must keep behaviour (liveness, boundedness). So check the safe conditions below before applying. If a condition is too hard, use the strict simple version.

### R1 — Place substituable (fusion of transitions in series)
- Place p with exactly ONE input transition t1 and ONE output transition t2 (t1 != t2).
- Weights: Post[p][t1] = Pre[p][t2] (usually 1). M0[p] = 0.
- p is the ONLY input place of t2 (t2 has no other input place) — keep strict.
- Apply: delete p, t1, t2; create t12 with: inputs = inputs of t1; outputs = outputs of t1 (minus p) + outputs of t2. (Weights add if same place.)

### R2 — Identical places (parallel places)
- Places p1, p2 with same input transitions, same output transitions, same arc weights both sides, same M0.
- Apply: delete p2 (and its arcs). Keep p1.

### R3 — Identity transition (neutral transition)
- Transition t whose input places = output places with same weights (only elementary loops, Pre[.][t] = Post[.][t]). Firing changes nothing.
- Apply: delete t and all its arcs.

### R4 — Identical transitions (duplicate)
- Transitions t1, t2 with same input places+weights and same output places+weights.
- Apply: delete t2 and all its arcs. Keep t1.

### R5 — Fusion of places in series
- Transition t with exactly ONE input place p1 and ONE output place p2, both weights = 1. (Also p1 != p2. Strict: t is only output of p1 and only input of p2 — if not, skip.)
- Apply: merge p1 and p2 into p12: inputs = inputs of p1 + inputs of p2 ; outputs = outputs of p1 + outputs of p2 ; M0[p12] = M0[p1] + M0[p2]; delete t.

### R6 — Identity place (self-loop place)
- Place p that is both input and output of a transition t (loop) with equal weights, AND p never blocks: M0[p] >= weight of loop arcs and p has only loop arcs (no other connection) — then p is useless.
- Apply: delete p and its in/out arcs. Keep t.

Order hint for "reduce all": loop rules until nothing changes. Suggested order: R3, R6, R4, R2, R5, R1.

Done when: each rule has detect+apply, log works, before/after state counts shown, at least 1 demo net per rule.

---

## 3. EXTRA TOKEN-SAVING ADVICE (for user)

- Give Cursor THIS file once, then say: "Phase 1 go". Only paste errors, not whole logs.
- Start new chat per phase. Tell it: "read PROJECT_BRIEF.md, do Phase N only".
- Use `.cursorrules` / Rules for Cursor: paste Section 0 there so it applies every time.
- Use cheaper model for UI tweaks, stronger model only for reduction logic + Karp–Miller.
- Tag only needed files with `@file`, not whole codebase.
- Commit to git after each phase so Cursor can undo, not re-generate.

## 4. DELIVERABLES CHECKLIST
- [ ] Phase 1: graphic + matrix input, synced
- [ ] Phase 2: reachability graph + stats + cap
- [ ] Phase 3: 6 reductions + log + before/after comparison
