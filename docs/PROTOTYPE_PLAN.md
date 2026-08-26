# Prototype Plan

## Phase 0 — Repo/scaffold

Included in this package.

Deliverables:

- Svelte 5 + Vite SPA (TypeScript);
- synthetic percussion via Web Audio;
- SVG-based circular view;
- basic generator state and deterministic PRNG;
- tests for preservation logic.

## Phase 1 — Core interaction proof

Goal: determine whether the concept is fun before building integrations.

### Must-have

- two useful default rings;
- play/stop;
- global BPM;
- shared global cycle;
- add/remove rings;
- ring resolution;
- ring density;
- ring distribution;
- ring rotation;
- ring variation;
- direct hit dragging;
- add/remove/disable hit;
- velocity override;
- chance override;
- random/seeded probability;
- pinned manual edits survive ring changes;
- visible playhead.

### Do not spend time on yet

- Audiotool auth/export;
- mobile polish;
- MIDI hardware;
- melody;
- effects;
- preset browser;
- advanced sound library;
- cloud persistence.

## Phase 2 — Musical-quality pass

Only after Phase 1 UX is coherent.

Sequenced implementation tasks (role-aware Groove, metrical velocity, swing, MIDI capture, layout/rotate, recipes) live in [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

Focus:

- Distribution algorithm variants;
- stable density growth/reduction;
- better variation neighborhoods;
- re-quantization quality;
- curated default pattern profiles;
- curated percussion samples if synthetic sounds are insufficient;
- whole-object macro experiments.

A/B test algorithms with identical UI. Do not conflate musical algorithm quality with visual design.

## Phase 3 — UX validation

Run short observed sessions.

### Test tasks

1. “Make this beat busier without manually placing hits.”
2. “Shift the snare-like layer later.”
3. “Make one event quieter.”
4. “Make one event happen only sometimes.”
5. “Move one event, then make the ring denser. What do you expect to happen?”
6. “Change this ring from 16 divisions to 12.”
7. “Add a third layer.”
8. “Get back to the exact same probabilistic performance.”

### Watch for

- users manually editing every step instead of using ring rules;
- confusion about Distribution vs. Variation;
- inability to identify which ring/element is selected;
- surprise when pinned edits survive/change;
- probability visualization being unreadable;
- ring density becoming visually cluttered;
- circular editing becoming slower than a normal grid.

## Phase 4 — Decide product architecture

**Decided (2026-08-25):** prototype UI is **Svelte 5 (runes) + Vite SPA** (not SvelteKit). Domain/audio remain plain TypeScript. See `DECISIONS.md` and completed [`SVELTE_MIGRATION_PLAN.md`](SVELTE_MIGRATION_PLAN.md).

Still open for later production hardening (not required to change the UI framework again):

- Canvas/WebGL only if measured SVG performance demands it;
- Web Audio with AudioWorklet scheduler if the main-thread scheduler proves insufficient.

Do not lock additional heavy stack before the interaction model is validated with users.

## Phase 5 — Audiotool integration spike

See `FUTURE_AUDIOTOOL.md`.

Goal: prove that a captured realization can be written as useful editable data in an Audiotool project without using Nexus as the live musical clock.

## Prototype acceptance criteria

The prototype is ready for user testing when:

- no action that changes density/resolution destroys pinned events in ordinary cases;
- seeded mode reproduces the same firing decisions;
- playback remains stable while editing;
- the current ring and hit are always inspectable;
- adding a ring produces sound immediately;
- changing ring-level controls is faster than manually constructing the same pattern;
- there is no timeline/piano-roll/step-grid primary view.
