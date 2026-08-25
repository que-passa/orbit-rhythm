# Algorithm Specification and Research Notes

The generator is the core differentiator. A polished circle around a conventional step sequencer is not enough.

## 1. Required properties

The generator should be:

- deterministic given state + seed;
- **configuration-identical** (same config ⇒ same pattern, including attributes);
- incremental and **invertible** under exploration macros;
- constraint-aware;
- stable under small parameter changes;
- capable of musically useful output without manual step editing;
- reversible/understandable enough for live exploration and generator evaluation.

## 1a. Reproducibility contract (normative for evaluation)

Three levels; the product requires **A** and **B**. **C** is desirable but secondary.

| Level | Meaning | Status intent |
|---|---|---|
| **A. Pure mapping** | `pattern = f(configuration, seed)` with no hidden time/order dependence | Required |
| **B. Invertible morphs** | Dragging a macro away and back restores the prior pattern for that axis | Required for Busy and ring Density; Rotate already; Groove as far as practical |
| **C. Path independence** | Setting knobs to values V in any order yields the same pattern | Desirable; may trade against incremental morph fidelity — document if sacrificed |

**Configuration** includes: macros, per-ring params (`density`, `distribution`, `rotation`, `resolution`, `variation`, `busyAnchor`, `snap`, …), pinned hits, seed, and the durable unpinned hit set when hits are authored state.

**Same pattern** includes: sorted onset phases per ring, velocities/chances of corresponding hits, and stable hit keys (not ephemeral runtime IDs).

**Known debt (cleared 2026-08-22 unless noted):**

- ~~Busy rematerializes unpinned hits~~ → `reconcileDensity` + `latentHits` park/restore;
- ~~hit IDs are time-based~~ → `hit-${ringId}-${hitSeq}`;
- ~~Busy vs default ring creation use different seed offsets~~ → shared `ringSeed`;
- ~~Mutate/Groove results discarded by Busy~~ → latent restore + Groove morphs latent;
- ~~tests assert density/phases only~~ → round-trips assert ids + velocities + phases.

Remaining research: Euclidean continuum musical tuning (cluster pole quality), Busy staircase feel, path-independence (Level C) across mixed macro orderings.

## 2. Data representation

Represent hit timing internally as normalized phase `p ∈ [0,1)`.

For snapped rings:

`step = round(p * resolution) mod resolution`

`p = step / resolution`

Rotation should be a separate ring transform when possible:

`displayedPhase = wrap(p + rotation)`

where `rotation ∈ [0,1)` is a continuous phase offset. The subdivision grid stays fixed; rotation turns hits under it. This is non-destructive: hit phases are not rewritten when rotating.

## 3. Density reconciliation

### Increase density

Given current events and pinned constraints:

1. keep all current hits;
2. enumerate free candidate subdivisions;
3. score each candidate for the current Distribution regime;
4. add the best candidate;
5. repeat until target density reached.

This means density `k → k+1` changes only one event.

### Reduce density

1. never remove pinned/manual events automatically;
2. among unpinned hits, estimate each hit’s structural importance;
3. remove the least costly/redundant hit;
4. repeat until target reached.

If pinned hits exceed requested density, preserve them and expose that the requested density is over-constrained rather than silently deleting user work.

## 4. Distribution / Groove

Groove/Distribution is an invertible continuum:

- even pole: Euclidean/maximally-even placement on free steps (pins occupy constrained steps);
- cluster pole: free steps nearest the downbeat;
- `phase = lerp(cluster, even, distribution) + grooveResidual`.

Storage `distribution` is **evenness** (`1` = even, `0` = cluster). The UI Groove knob presents the complementary amount (`grooveAmount = 1 − distribution`) so turning Groove up moves toward the cluster pole.

`syncGrooveResiduals` runs after non-Groove phase authorship (density, mutate, drag, manual) so residuals capture the durable deviation. Groove itself only reapplies the continuum; it does not rewrite residuals.

Snapped rings resolve continuum results onto unique subdivision steps deterministically so Busy park/restore remains identity-safe.

## 5. Euclidean rhythms as one useful endpoint

Godfried Toussaint’s 2005 work describes “Euclidean rhythms” whose onsets are distributed as evenly as possible, and later work formalizes their circular distance/evenness properties.

Use Euclidean/maximally-even patterns as:

- a reference point for “very even” distribution;
- a deterministic candidate generator;
- not the entire product.

Do not reduce Distribution to a binary “Euclidean on/off.”

## 6. Resolution changes

Goal: preserve perceived phase relationships when changing grid granularity.

Basic algorithm:

1. keep each hit’s normalized phase;
2. map to nearest subdivision in new resolution;
3. preserve pinned hits first;
4. detect collisions;
5. resolve unpinned collisions by searching nearest free position with minimum phase displacement;
6. if snapping is off, retain continuous phase exactly.

Research question: whether perceptual similarity is better preserved by nearest-phase mapping, circular swap distance, gap-vector similarity, or a hybrid.

## 7. Variation

Variation should mutate within a bounded neighborhood.

Recommended model:

- `variation = 0`: no mutation;
- low values: move one/few unpinned hits ±1 nearby subdivisions;
- medium: move more hits and/or farther;
- high: allow substantial redistribution, still respecting density, pinned hits, and ring resolution.

Variation should use a deterministic seed so a slider/value is reproducible.

Avoid changing velocity/chance unless Variation explicitly has submodes later. V1 Variation can target timing only.

## 8. Probability

### Random mode

Resolve with runtime randomness.

### Seeded mode

Use a stable PRNG input such as:

`hash(globalSeed, ringId, hitId, cycleIndex)`

Then compare normalized output against hit chance.

This makes a hit’s outcome independent of evaluation order and stable across refactors/scheduler batching.

Do **not** use one mutable PRNG stream shared by the whole scheduler if exact repeatability matters; insertion/removal of one event would shift every subsequent random result.

## 9. Manual overrides as constraints

Pinned events are hard constraints during reconciliation.

A future richer model can pin individual properties:

- timing pin;
- velocity pin;
- chance pin;
- enabled-state pin.

V1 can pin the whole hit after any manual edit to keep the interaction understandable and implementation manageable.

## 10. Over-constrained states

Examples:

- density requested below number of pinned hits;
- resolution change maps several pinned hits to one subdivision;
- free-timed pinned hit cannot be represented exactly after snap is enabled.

Do not silently destroy user intent.

Possible strategies:

- allow temporary density > requested density and show a constraint badge;
- permit stacked hits if both are pinned;
- ask only when an operation would be destructive;
- provide “reconcile overrides” as an explicit later command.

## 11. Audio scheduling

For a browser prototype:

- Web Audio clock is authoritative;
- use lookahead scheduling (e.g. scheduler tick ~25 ms, audio lookahead ~80–120 ms);
- derive event times from normalized phase and global cycle duration;
- do not use `setInterval` itself as the musical clock;
- schedule only a short horizon so edits are heard quickly;
- use `requestAnimationFrame` only for visuals.

## 12. Research backlog for the generator

Highest priority:

1. continuous, stable Distribution mapping;
2. best-next-hit algorithm for density growth;
3. least-destructive removal score;
4. pattern-preserving resolution transforms;
5. over-constrained override behavior;
6. meaningful global “simplify/intensify” transforms;
7. whether cross-ring relationships are needed after independent rings work.
