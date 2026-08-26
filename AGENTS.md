# Agent Instructions

This project is being developed agentically. Treat this file and `docs/PRODUCT_SPEC.md` as product authority unless a newer explicit decision is added to `docs/DECISIONS.md`.

## Non-negotiable product invariants

1. **The circle is structural, not decorative.** Angle represents time/phase within one repeating global cycle.
2. **All rings complete one revolution in the same global duration.** Do not add independent ring loop lengths in v1.
3. **BPM is global.** Global meter/subdivision/bars define the default grid; rings may override meter and/or subdivision inside the shared cycle.
4. **Generation is primary; step programming is secondary.** Do not turn the app into a radial 16-step sequencer with generative buttons bolted on.
5. **Generated events remain directly editable.** Local edits must not require “baking” or destroying the generator.
6. **Pinned/manual overrides survive later generator changes where possible.** Preservation is preferred over regeneration.
7. **Changes should morph existing structure rather than reshuffle the entire pattern.** Density 5→6 should usually add one event, not replace five.
8. **Velocity is visually encoded by brightness and subtle color tint** on a fixed-size lit pad.
9. **Chance is visually encoded by a pattern fill.**
10. **Continuous playback is the normal editing state.** Changes should be heard with low latency; playback must also be stoppable.
11. **The circle stays circular.** Do not stretch/deform the circle into an ellipse or arbitrary shape as an interaction mechanic.
12. **Prototype rhythm first.** Do not introduce melody/pitch or Audiotool integration until the rhythm interaction proves compelling.
13. **Same configuration ⇒ same result.** Exploration must be persistent and repeatable: given the same settings and seed (except explicit random probability mode), the same pattern must recur — including after returning macros such as Busy to a prior value. Rebuild-from-scratch exploration is a product failure, not an implementation detail.

## Product vocabulary

Use these terms consistently:

- **Cycle**: the global musical duration represented by one full revolution.
- **Ring**: one rhythmic layer inside the circular object.
- **Meter**: time-signature numerator (denominator fixed /4 in v1).
- **Subdivision**: steps per beat (8th / 16th / 32nd).
- **Bars**: how many bars one revolution represents.
- **Resolution**: derived step count on a ring (effective meter × subdivision × bars).
- **Density**: target number of generated hits on a ring.
- **Distribution**: how even vs. characteristic (role-clustered) the generated spacing is.
- **Rotation**: phase offset applied to the ring.
- **Variation**: bounded mutation, not full randomization.
- **Hit**: an event visible on a ring.
- **Override / pinned hit**: a user-edited event that later generation should preserve.
- **Realization**: one audible outcome after probability has been resolved.
- **Configuration identity**: the full recipe (macros, ring params, pins, seed, authored hits) that must map to one pattern.

## Engineering priorities

Prioritize in this order:

1. interaction feel and causality;
2. persistent/repeatable generation (config identity + invertible morphs);
3. stable, musically useful generation;
4. preservation semantics;
5. audio timing and deterministic probability;
6. visual legibility;
7. performance and polish;
8. integration/export.

Do not optimize for feature count.

## UI stack

The UI is **Svelte 5 runes** components under `src/components/`. Domain and audio live in `src/lib/` as plain TypeScript. Project commands live in `src/lib/project.svelte.ts`. Do not edit `src/main.ts` beyond the thin `mount(App)` entry — there is no string-template orbit UI.

## Algorithm expectations

Every generator-changing action must be deterministic given the current state and seed, except explicitly random live probability mode.

**Same configuration ⇒ same result** is required for generator evaluation. Prefer incremental, invertible morphs:

- adding density adds the best next event (stable identity/attributes);
- reducing density removes the least structurally important unpinned event (restorable on density increase);
- resolution changes re-quantize the current shape;
- variation moves a bounded number/distance of unpinned events;
- pinned events are constraints, not suggestions;
- global macros deform the current pattern; they must not rematerialize a disposable unpinned set.

Avoid “clear all and regenerate” except when the user explicitly requests a reset/new pattern.

## UX expectations

- Every ring-level control needs audible and visible feedback.
- If a control has a natural geometric mapping, direct manipulation should be considered first. Rotation is the canonical example.
- Do not hide essential state behind hover. Hover may cross-highlight related UI, but click/tap selection must expose the same information.
- The whole object should remain readable enough during playback to understand why events are occurring.
- Avoid dense unlabeled iconography.

## Browser / screenshot discipline

**Do not run browser actions** unless the user explicitly asks for browser automation in that message. Browser tools are slow, flaky, and almost never efficient. Prefer reading code, tests, typecheck/lint/build. If something must be verified in the browser, ask the user to check and report back (or share a screenshot). See `.cursor/rules/browser-usage.mdc`.

## Research discipline

`docs/RESEARCH_REFERENCES.md` distinguishes verified references from design hypotheses. Do not cite or copy competitor behavior without checking the linked primary/current source.

## Before implementing a major feature

1. State which product invariant it serves.
2. State what user action it enables.
3. State how it preserves existing musical structure.
4. Add or update tests for deterministic/preservation behavior.
5. Update `docs/DECISIONS.md` if the implementation introduces a new product decision.
