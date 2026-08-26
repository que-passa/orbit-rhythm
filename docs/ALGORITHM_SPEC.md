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

Remaining research: path-independence (Level C) is **not required** (D8). Cluster pole is role-metrical (Slice 1). Generated velocity is metrical (Slice 2). Density park uses metric/role keep-score with LIFO restore (Slice 3).

## 2. Data representation

Represent hit timing internally as normalized phase `p ∈ [0,1)`.

For snapped rings:

`step = round(p * resolution) mod resolution`

`p = step / resolution`

Rotation should be a separate ring transform when possible:

`displayedPhase = wrap(p + swingOffset(p, swing, beatsPerCycle) + rotation)`

where `rotation ∈ [0,1)` is a continuous phase offset and `swing ∈ [-1, 1]` is 8th-note shuffle (D5). Swing is computed from **authored** phase; rotation is applied after so spinning the object does not re-shuffle hits against 12 o’clock. The subdivision grid stays fixed; rotation and swing turn hits under it. These are non-destructive: hit phases are not rewritten.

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
2. among unpinned hits, score structural importance (`densityKeepScore`):
   nearest-neighbor uniqueness + normalized metric weight + role fit;
3. park the lowest-scoring hit into `latentHits` (LIFO stack);
4. repeat until target reached.

Restore on density increase pops `latentHits` last-in-first-out **before** creating new hits. Changing *which* hit is parked does not break Busy A→B→A as long as restore remains a stack of those identities. Do not rematerialize-from-pins for exploration.

If pinned hits exceed requested density, preserve them and expose that the requested density is over-constrained rather than silently deleting user work.

### Generated velocity (Slice 2)

New hits from `createGeneratedHit` / `materializeDensity` / density growth:

`velocity = clamp(baseVelocityFromWeight(step) + residual)`

- `baseVelocityFromWeight` maps LHL `normalizedMetricWeight` into `[0.52, 0.92]` so the bar downbeat is brightest.
- `residual = (deterministic01(seed, ringId, step, "velocity") − 0.5) × 0.1` (span ~0.10 so weight remains the signal).
- Groove, Busy, Rotate, and Mutate **do not** rewrite velocities of existing hits. Park/restore keeps the parked identity’s velocity.
- Manual velocity edits still pin the hit. There is no live “Re-accent” command in this slice.

## 4. Distribution / Groove

Groove/Distribution is an invertible continuum (D1, Slice 1):

- cluster pole: **role-metrical** free steps from `roleStepScore` (kick → strong beats, snare/clap → backbeat, hats → offbeat fill, tom → downbeats, rim → “and”s). Downbeat-distance ranking is fallback only for an unknown sound;
- away pole: Euclidean/maximally-even placement on free steps (pins occupy constrained steps), rotated so the first onset occupies the first free step, **only when that set is a different interval necklace** from the cluster. **If Euclidean is a rotation of the role skeleton** (same wrapping IOIs — snare `[4,12]` vs `[0,8]` on 16ths, hat four-and vs beats, kick `E(4,16)` vs 4-on-the-floor), replace it with a weak-before-strong set: keep the strongest half of the cluster, anticipate the rest by an 8th (binary) or one tatum (triplet). If that 8th is a multiple of the cluster spacing (kick every-2 on 32nds), use one tatum instead. The test is necklace identity, not set identity. Groove must change inter-onset distances whenever `2 ≤ k ≤ n−2`; a lone hit may only move; full-grid / all-pinned may stay put;
- `phase = lerp(cluster, away, distribution) + grooveResidual`.

Storage `distribution` is **evenness** (`1` = away pole, `0` = characteristic / role-cluster). The UI Groove knob presents the complementary amount (`grooveAmount = 1 − distribution`) so turning Groove up moves toward the role pole. Caption: “even ↔ characteristic” (away is Euclidean when that is a different shape).

Density growth `candidateScore` mixes the same evenness vs role weights plus a tiny seeded tie-break. First-onset downbeat bias applies only to kick and tom.

Default kick/snare/clap/tom/rim profiles use `rotation: 0` and `distribution: 0` so Play is a beat without a snare rotation hack. Hat stays near even (`distribution: 0.92`). Global Groove still writes one evenness number to every ring; each ring’s cluster pole is role-specific (D4).

`syncGrooveResiduals` runs after non-Groove phase authorship (density, mutate, drag, manual) so residuals capture the durable deviation. Groove itself only reapplies the continuum; it does not rewrite residuals. New rings are placed onto the current continuum so Play is not locked off-pole by density-placement residuals. Groove morphs **audible** unpinned hits; parked `latentHits` keep their phases (Busy restore) and occupy steps so Groove does not stack on them.

Snapped rings resolve continuum results onto unique subdivision steps deterministically so Busy park/restore remains identity-safe.

## 4b. Swing (Slice 4, D5)

`swingOffset` in `src/lib/swing.ts` warps each beat of **authored** phase as a pair of 8ths. Every onset moves when swing ≠ 0: cycle downbeat least, other beat onsets more, offbeat 8ths most. Negative rushes. Rotation is added after that offset. Groove / Density / Mutate operate on unswung `hit.phase`. Audio and MIDI capture use `displayedPhase` so export matches playback.

## 4a. Metrical weight and role scores (Slice 0–1, 2026-08-26)

Helpers in `meter-weight.ts`, `roles.ts`, and `rhythm-metrics.ts`. Slice 1 **uses** `roleStepScore` / `rankStepsForRole` for the Groove cluster pole and density `candidateScore`. Slice 2 uses `generatedVelocity` from metric weight. Slice 3 uses metric weight and role fit in density park. These functions are deterministic and have no DOM / Svelte / Nexus imports.

### Metric weight (`src/lib/meter-weight.ts`)

`metricWeight(step, resolution, beatsPerBar, stepsPerBeat)` is an LHL-style hierarchy: how many nested pulse levels include that step. The bar downbeat is always highest.

- Binary meters split periods by 2 (4/4 16ths: bar → half → beat → 8th → 16th).
- Odd meters (3/4, 5/4, 7/4) have **no** half-bar level.
- Triplet grids (`stepsPerBeat` 3, 6, 12) follow the *effective* step grid: the beat splits by 3, then by 2 if needed — not an assumed 16th grid.

Predicates: `isBeatStep`, `isBackbeatStep` (v1 3–8/4 frames), `isAndStep` (binary mid-beat “and”; last third of a triplet beat).

**Source fact:** Longuet-Higgins & Lee, “The Rhythmic Interpretation of Monophonic Music,” *Music Perception* 1(4), 1984. **Project inference:** backbeat mapping for 3/5/6/7/4 and triplet “and”s; integer depth rather than LHL’s original parsing procedure.

### Role scores (`src/lib/roles.ts`)

`roleStepScore(sound, step, meter)` is a **soft** preference in ~[0, 1] (D3). Pins always win; a full role slot never blocks density.

| Sound | Cluster-pole preference (D1) |
|---|---|
| kick | strong beats, bar downbeat highest |
| snare / clap | backbeat (2 and 4 in 4/4 16ths) |
| hat | offbeat “and”s / fill — must not collapse onto step 0 |
| tom | downbeats of the ring’s effective meter |
| rim | offbeat “and”s |

### Evenness and syncopation (`src/lib/rhythm-metrics.ts`)

- `evenness(onsets, steps)`: Toussaint pairwise **unit-circle chord** lengths, divided by the regular *k*-gon mean so a perfectly even *k*-set scores 1. Euclidean `E(k,n)` is at least as even as clustered-to-downbeat. Empty / singleton patterns score 1.
- `syncopationScore`: LHL 1984 — for each onset, scan forward to the next onset (circular); the first rest that is metrically stronger adds `weight(rest) − weight(onset)`.
- `interOnsetIntervals`: wrapping step gaps. Groove uses necklace identity of these gaps to decide whether Euclidean is a different shape from the role skeleton.

**Not chosen:** Keith (1991) syncopation. One oracle only; LHL shares the weight function. Slice 9 may reuse this score; it must not silently switch to Keith.

**Oracles:** tests compare `euclideanOnsets` necklaces to published Toussaint/Bjorklund patterns and to `euclidean-rhythms` (`getPattern`) as a **dev/test-only** import. Bresenham vs Bjorklund may differ by rotation; comparison is interval-necklace identity. That package is not part of the app bundle or the live generator.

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
3. ~~least-destructive removal score~~ → Slice 3 `densityKeepScore` (crowding + metric weight + role fit; LIFO restore);
4. pattern-preserving resolution transforms;
5. over-constrained override behavior;
6. meaningful global “simplify/intensify” transforms;
7. whether cross-ring relationships are needed after independent rings work.
