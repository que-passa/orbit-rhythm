# Implementation plan — musical usefulness

Checked against code and research on **2026-08-26**. This plan turns the rhythm-theory report into sequenced slices. It does **not** authorize a clear-and-regenerate generator, independent ring loop lengths, melody, or Audiotool.

**Progress:** Slices 0–6 + Nav complete (2026-08-26). Next: Slice 7 (direct circular rotate). Slices 9–10 wait until 1–4 have been heard.

**Invariants every slice must keep**

1. Angle is time/phase in one shared global cycle.
2. Same configuration + seed ⇒ same pattern (ids, phases, velocities, chances).
3. Exploration knobs morph; they do not rematerialize. Pins are hard constraints.
4. Domain stays in `src/lib/` (no DOM, no Svelte, no Nexus).
5. Web Audio is the musical clock.

**Product authority:** `PRODUCT_SPEC.md`, `DECISIONS.md`, `ALGORITHM_SPEC.md` §1a. Lock any new product decision in `DECISIONS.md` **before** coding that slice.

---

## Recommended product locks (decide once, then implement)

Do these at the start of Slice 0. Defaults below are the recommended choices from the 2026-08-26 research.

| ID | Question | Recommended lock | Why |
|---|---|---|---|
| D1 | Groove: rename, split knobs, or retarget the cluster pole? | **Retarget the cluster pole to role-metrical steps.** Keep one Groove knob. Even pole stays Euclidean. Cluster pole becomes kit-role targets (kick → strong beats, snare → backbeat, hats → even/offbeat fill), not “all hits toward 12 o’clock.” | Control bar is already Busy / Groove / Rotate / Vary. A fourth object knob can wait. Role-cluster makes Groove musically true without a rename-first UX churn. |
| D2 | If Groove still confuses users after D1? | Fallback label **Feel** (even ↔ characteristic). Do not reuse “Groove” for swing. | DAW “groove” means swing. Academic groove means medium syncopation. |
| D3 | Role weights: hard constraints or scores? | **Soft scores** with pins always winning. Never refuse a density target because a role slot is full — fall back to next-best free step. | Matches over-constrained Density badge pattern. |
| D4 | Global Groove / Busy vs roles | Global Groove still writes one evenness value to every ring, but **each ring’s cluster pole is role-specific**. Busy stays fill-ratio scaling. | One object, distinct voices. |
| D5 | Swing | New **continuous transform** (Rotate-class), object + ring, default 0. Not the Groove knob. | Invertible; does not rebuild hits. |
| D6 | MIDI | Capture **one cycle** of realized events (chance resolved in current probability mode). GM drum map. No hardware I/O in this plan. | Architecture already sketches `CapturedCycle`. Hardware MIDI is Phase 1 “do not spend time on yet.” |
| D7 | Ring layout | After roles land: **denser / faster voices outward** (hats outer, kick inner) without changing ring *index* in project state. | Fitts + London outer-fast. Selection continuity: radii may change only when ring *count* changes, not on select. |
| D8 | Path-independence (Level C) | **Not required** for these slices. Level B invertibility is enough. | Already an open product question. |

If a lock is rejected, rewrite only the dependent slice; do not silently change semantics mid-implementation.

---

## Dependency graph

```mermaid
flowchart TD
  S0[Slice 0: meter/role helpers + oracles]
  S1[Slice 1: role-metrical Groove pole]
  S2[Slice 2: metrical default velocity]
  S3[Slice 3: density redundancy uses metric weight]
  S4[Slice 4: swing transform]
  S5[Slice 5: MIDI cycle capture]
  S6[Slice 6: ring layout denser-outward]
  S7[Slice 7: direct circular rotate]
  S8[Slice 8: necklace seed recipes]
  S9[Slice 9: optional syncopation axis]
  S10[Slice 10: cross-ring complementarity]
  Nav[Parallel: layer nav/selection]

  S0 --> S1
  S1 --> S2
  S1 --> S3
  S2 --> S4
  S3 --> S4
  S1 --> S5
  S2 --> S6
  Nav --> S7
  S1 --> S8
  S4 --> S9
  S8 --> S10
```

Ship order is **0 → 1 → 2+3 (can parallel after 1) → 4 and 5 (parallel) → 6 → 7 → 8 → 9 → 10**. Navigation/selection (`OPEN_QUESTIONS`) is not a generator task; finish or stabilize it **before Slice 7**.

Do **not** start Slices 9–10 until Slices 1–4 have been heard. They are optional product expansions.

---

## Slice 0 — Meter helpers and test oracles

**Goal:** Own small, testable functions for metric weight, role targets, evenness, and (Keith or LHL) syncopation. No UI change. No change to live morph behavior yet.

**Invariant served:** configuration identity (oracles must be deterministic); generator stays independent of libraries.

**User action:** none (foundation).

**Preservation:** none yet.

### Work

- Add `src/lib/meter-weight.ts` (or extend `meter.ts` if the file stays small):
  - `metricWeight(step, resolution, beatsPerBar, stepsPerBeat) → number` (downbeat highest; binary/ternary subdivision weights in the LHL / Keith spirit).
  - `isBeatStep`, `isBackbeatStep` for simple/compound 3–8/4 frames used in v1.
  - Handle triplet grids: weights follow the *effective* step grid, not an assumed 16th grid.
- Add `src/lib/roles.ts`:
  - Per-`SoundKind` preferred-step scoring (kick / snare / clap / hat / tom / rim).
  - Clap shares snare backbeat bias; tom prefers its own downbeats on the ring’s effective meter; rim prefers offbeats or “and”s.
- Add `src/lib/rhythm-metrics.ts`:
  - Own `evenness` (Toussaint pairwise chord lengths on the unit circle, normalized).
  - Own `syncopationScore` (Keith 1991 or LHL 1984 — pick one, document in ALGORITHM_SPEC).
  - Optional `interOnsetIntervals` for later Groove interpolation.
- Tests in `tests/meter-weight.test.ts` and `tests/rhythm-metrics.test.ts`.
  - Euclidean `E(k,n)` evenness ≥ clustered-to-downbeat evenness for several `(k,n)`.
  - Oracle cross-check: compare a few `euclideanOnsets(k, n)` patterns to `@tonaljs/rhythm-pattern` **or** `euclidean-rhythms` in a **dev/test-only** import. Do **not** add those packages to the app bundle.
  - If using the Python `euclidean-rhythm` package, keep it as a documented manual/script oracle — do not add Python to CI unless already present.

### Files

- New: `src/lib/meter-weight.ts`, `src/lib/roles.ts`, `src/lib/rhythm-metrics.ts`
- Tests as above
- `docs/ALGORITHM_SPEC.md` — new subsection “Metrical weight and role scores”
- `docs/DECISIONS.md` — lock D1–D4 (and D8)

### Acceptance

- `npm test` covers weight/role/metrics with no UI or generator behavior change.
- No npm dependency in production for Euclidean/syncopation.

### Out of scope

- Changing `candidateScore` or Groove continuum (Slice 1).

---

## Slice 1 — Role-metrical Groove pole (P0)

**Goal:** Cluster pole is “characteristic for this voice,” not “everyone piles on beat 1.” Even pole stays Euclidean on free steps. Pins stay fixed. A→B→A Groove still restores.

**Invariant served:** generation is primary; morphs are invertible; kit as one instrument.

**User action:** turn object or layer Groove; kick stays on the one, snare stays (or moves toward) backbeat, hats stay relatively even.

**Preservation:** pinned hits unchanged; unpinned identities preserved; `grooveResidual` still captures deviation from the *new* continuum.

### Work

- Replace `clusterStepsFromFree` in `generator.ts` with role-ranked free steps from `roles.ts` (downbeat-distance ranking becomes the **fallback** only when a role has no preference, e.g. unknown sound).
- Keep `awayStepsFromFree` (Euclidean on free steps when the necklace differs; otherwise weak-before-strong).
- Keep `continuumSlots` + `lerpPhase` + `grooveResidual` + unique-step snap.
- `candidateScore` for density growth: mix evenness, role weight, and current `distribution` (even vs role-cluster), plus the existing tiny seeded tie-break. Remove the “first onset must be step 0” bias **or** keep it only for kick-like roles.
- `applyGlobalDistribution` still writes the same `distribution` number; poles differ per ring sound.
- Default profiles: snare can drop the magic `rotation: 0.25` if the cluster/even placement now lands backbeats at Groove 0% or at default evenness — verify which default Groove amount still yields 2-and-4. Prefer **rotation 0** + role scoring so Rotate remains a pure phase offset, not a hidden backbeat hack.
- Tests:
  - Kick density 4 on 16 steps, high cluster (Groove up): onsets prefer 0, 4, 8, 12 (beats).
  - Snare density 2: prefers 4 and 12 (backbeat in 4/4 16ths), **not** 0 and 8, at the cluster pole.
  - Snare density 2 away pole must change **interval necklace / IOIs**, not only rotate onto 1 and 3.
  - Hats: cluster pole must **not** collapse onto step 0; default-density even pole remains Euclidean (different necklace).
  - Groove A→B→A restores ids + phases + velocities (extend existing Busy/Groove round-trips).
  - Pins on a “wrong” role step survive; unpinned material moves around them.
  - Global Groove does not assign the same *steps* to kick and snare.

**Necklace amendment (2026-08-26):** `awayStepsFromFree` uses Euclidean only when that k-set is a different interval necklace from the role skeleton. Same wrapping IOIs (snare `[4,12]` vs `[0,8]`) take the weak-before-strong displaced pole — not another one-off set-equality patch.

### Files

- `src/lib/generator.ts`, `src/lib/roles.ts`
- `tests/generator.test.ts`
- `docs/ALGORITHM_SPEC.md` §4 Distribution / Groove
- `docs/DECISIONS.md`, `docs/INTERACTION_MODEL.md` (Groove meaning)
- Copy: `ControlBar` knob hint if there is causality text; `labels.ts` display strings only if D2 rename is chosen

### Acceptance

- Default two-ring Play still sounds like a beat (kick + backbeat), not a Euclidean necklace on both layers.
- Turning Groove up does not drag snares onto 1.
- Existing invertibility tests still pass.

### UI

- No extra knob. Optional: knob subtitle / inspector line “even ↔ characteristic” (not “clustered to downbeat”).

---

## Slice 2 — Metrical default velocity (P0)

**Goal:** New generated hits get velocity from metric weight, plus a small seeded residual. Manual velocity still pins.

**Invariant served:** velocity encoding is meaningful; generated events remain editable.

**User action:** add density / new ring / Reset materialize — downbeats read brighter.

### Work

- `createGeneratedHit`: `velocity = clamp(baseFromWeight(step) + residual)` with residual from `deterministic01(seed, ringId, step, "velocity")` at a **narrow** range (keep roughly 0.08–0.12 span so weight remains the signal).
- Do **not** rewrite velocities of existing hits on Groove/Busy morphs (identity preservation). Only new hits and explicit Reset/`materializeDensity` get new velocities.
- Optional later: “Re-accent” gated command — out of this slice.
- Tests: same seed + step ⇒ same velocity; beat-1 velocity > offbeat velocity for kick on 16ths; Busy park/restore keeps old velocities.

### Files

- `src/lib/generator.ts`, `src/lib/meter-weight.ts`
- `tests/generator.test.ts`
- `docs/ALGORITHM_SPEC.md` § density / hit creation

### Acceptance

- Orbit shows a pulse hierarchy without changing pad size.
- Round-trip tests still assert velocities of *surviving* hits.

---

## Slice 3 — Density removal / restore scoring (P0)

**Goal:** When Busy/Density drops, park the least **structurally** important unpinned hit, not merely the geometrically closest pair.

**Invariant served:** density k→k−1 is one event; restore LIFO remains unless we document a change.

**User action:** turn Busy down; the downbeat kick remains longer than a redundant offbeat.

### Decision inside this slice

LIFO restore (`latentHits` stack) currently makes Busy invertible **by construction**. If removal order becomes “least important,” restore must still be invertible:

- **Keep LIFO** of whatever was parked (recommended). Changing *which* hit is parked does not break A→B→A as long as park/restore is still a stack of those identities.
- Do **not** switch to rematerialize-from-pins.

### Work

- Replace `redundancyScore` with a cost that combines: nearest-neighbor crowding, **inverse metric weight**, and **inverse role fit** (a snare on the backbeat is expensive to remove).
- Tests: 4-on-the-floor kick + extra offbeat; sparsify by 1 removes the offbeat, not beat 1. Pins never removed. Busy min↔max round-trip still restores ids and velocities.

### Files

- `src/lib/generator.ts`
- `tests/generator.test.ts`
- `docs/ALGORITHM_SPEC.md` §3

### Acceptance

- Busy staircase still one hit per quantum of density.
- Musical sparsify: skeleton of the beat survives.

---

## Slice 4 — Swing transform (P1)

**Goal:** Continuous, invertible offbeat delay. Downbeats stay; weak subdivisions slip later (or earlier if bipolar). Audible mid-drag. Does not deform the circle.

**Invariant served:** rotation-class continuous transform; grid stays fixed at 12 o’clock.

**User action:** drag Swing; hats/offbeats shuffle; kick on 1 does not move.

### Work

- State: `swing: number` in `[0,1)` or `[-1,1]` per ring; `macros.swing` for object-level (same delta to all rings, like Rotate).
- Displayed/scheduled phase: `wrap(hit.phase + ring.rotation + swingOffset(hit.phase, swing, meterFrame))`.
  - `swingOffset` is 0 on beat steps; rises toward the following offbeat (8th or 16th — pick **16th-note swing** as default, with 8th as a later mode if needed).
- **Do not rewrite `hit.phase`** while swinging (same as Rotate).
- Audio: `displayedPhase` (or a new `scheduledPhase`) must include swing so the scheduler hears it; invalidate lookahead on drag like Rotate.
- UI: object + ring knob. If the bar is too tight, ring-only first, then object. Label **Swing**, never Groove.
- Tests: swing 0 = identity; A→B→A; beat steps unmoved; offbeat delay monotonic in swing amount; snap-off rings still apply swing to continuous phase; pins are not “unpinned” by swing.

### Files

- `src/lib/types.ts`, `src/lib/generator.ts` (or `src/lib/swing.ts`), `src/lib/audio.ts`, `src/lib/labels.ts`
- `src/lib/project.svelte.ts`, `src/components/ControlBar.svelte`
- `src/lib/geometry.ts` / `HitPad.svelte` if visual phase uses `displayedPhase`
- Tests: `tests/swing.test.ts`, extend generator + audio if there are scheduler tests
- `docs/DECISIONS.md` (D5), `ALGORITHM_SPEC.md`, `INTERACTION_MODEL.md`

### Acceptance

- Dragging Swing feels like Rotate: every sample can change audio/visuals.
- Groove/Density/Mutate still operate in **unswung** phase space (authored grid), then swing is a view/playback transform.

### Out of scope

- GrooVAE / Magenta humanize.
- Per-hit microtiming editor.

---

## Slice 5 — MIDI cycle capture (P1)

**Goal:** Download one realized cycle as a Standard MIDI File (GM percussion). Generator stays editable.

**Invariant served:** capture ≠ generator; Web Audio remains the live clock.

**User action:** Play (optional), click Export MIDI, get a file that opens in a DAW.

### Work

- Domain: implement `CapturedHit` / `CapturedCycle` from `ARCHITECTURE.md` in `src/lib/capture.ts`.
  - Resolve chance with the **current** `probabilityMode` and seed (seeded: one canonical cycleIndex 0; random: this click’s realization, documented).
  - Map `SoundKind` → GM drum notes (kick 36, snare 38, hat 42 closed, clap 39, tom 45, rim 37 — document the table).
  - Time = `phase * cycleDuration`; velocity 1–127 from hit velocity.
- I/O adapter: `src/lib/midi-export.ts` using `@tonejs/midi` **only here**, not in `generator.ts`.
- UI: Settings menu or object-level control **Export MIDI**. No Audiotool.
- Tests: deterministic capture in seeded mode; muted rings omitted; disabled hits omitted; chance 0 never appears; file bytes or parsed note list stable.

### Files

- New `src/lib/capture.ts`, `src/lib/midi-export.ts`
- `src/components/SettingsMenu.svelte` (or TopGlobals)
- `package.json` — `@tonejs/midi`
- `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (D6)
- Tests: `tests/capture.test.ts`

### Acceptance

- A 4/4 16th two-ring pattern imports into a DAW on the drum channel with recognizable kick/snare placement.
- Export does not mutate project state.

### Out of scope

- Web MIDI hardware, multi-cycle export, WAV bounce, Audiotool Nexus.

---

## Slice 6 — Denser rings outward (P2)

**Goal:** Hats and high-resolution layers get larger Fitts targets. Kick stays inner (slower / sparser). Selecting a ring does **not** change radii.

**Invariant served:** circle stays circular; visual continuity on select (`OPEN_QUESTIONS`).

**User action:** add a hat ring — it appears outside, easier to click.

### Work

- `rings[]` stays add-order for seeds. Radii **and layer tabs** use kit-role rank (inner → outer).
- Audit `makeDefaultRing` / add-ring: new hat/rim/clap should go **outward** in both geometry and tabs.
- Tests: `ringLayout` / `ringPaintOrder` — hat-like roles get radius ≥ kick and sit rightmost in tabs; selection does not change layout; pointer hit-testing still uses laid-out radii (`pointer.ts`).

### Files

- `src/lib/geometry.ts`, `src/lib/pointer.ts`, `src/lib/project.svelte.ts` (add ring)
- `src/components/OrbitStage.svelte`, `LayerPanel.svelte`
- `docs/DECISIONS.md` (D7), `INTERACTION_MODEL.md`

### Acceptance

- Three-ring kick/snare/hat: hat is outermost; inner kick pads stay larger in *radial thickness* than today if hat was inner — compare before/after.
- No jump when entering ring-level selection.

---

## Slice 7 — Direct circular rotate (P2)

**Goal:** Dragging tangent to a ring (or a dedicated rotate handle) spins hits against the fixed grid. Knob remains a numeric mirror.

**Depends on:** stable layer hit-testing (nav/selection pass). Hit-drag vs ring-rotate conflict must be specified.

**Invariant served:** rotation is the canonical geometric mapping.

**User action:** drag along empty ring arc (or modifier-drag) to rotate; drag a hit still moves that hit.

### Work

- Gesture rules (lock in DECISIONS):
  - Pointer on a **hit** (beyond pin threshold) → move hit.
  - Pointer on **empty ring body** with a rotate modifier **or** a visible rotate affordance → `applyRingRotation` / global rotate if object-level.
  - Avoid stealing clicks meant to add a subdivision hit.
- Continuous phase; audio horizon invalidate (already true for knob rotate).
- Tests: pointer helpers for “empty arc vs hit vs subdivision”; rotation monotonic with angle delta.

### Files

- `src/lib/pointer.ts`, `src/components/OrbitStage.svelte`, `src/lib/project.svelte.ts`
- `docs/INTERACTION_MODEL.md`, `docs/CONTROL_SYSTEM_RESEARCH.md` (mark rotate-gesture done)
- `tests/pointer.test.ts`

### Acceptance

- User can describe it as “turning the beat” without using the Rotate knob.
- No accidental pin when intending rotate; no accidental rotate when intending add-hit.

---

## Slice 8 — Necklace seed recipes (P2)

**Goal:** New ring / Reset can start from a named Euclidean necklace (tresillo, son clave, cinquillo, etc.) as **authored hits**, then Groove/Busy morph around them. Not a live “Euclidean mode” that rebuilds every tick.

**Invariant served:** generation + overrides; seeds are initial state, not a hidden generator.

**User action:** Add ring → optional recipe, or Reset → “New pattern: Tresillo.”

### Work

- `src/lib/recipes.ts`: table of `{ id, name, soundHint, pulses, steps, rotate }` using `euclideanOnsets` + rotation. Map onto current ring resolution (re-quantize like `changeResolution`).
- UI: add-ring or Reset submenu — 4–6 recipes max. Default path remains current profiles.
- After apply: hits are generated (unpinned) unless we decide recipes pin — **recommended unpinned** so Groove still morphs.
- Tests: tresillo on 8 or 16 is `E(3,8)` (or doubled); seed + recipe ⇒ identical phases; Busy still parks unpinned recipe hits.

### Files

- `src/lib/recipes.ts`, `generator.ts`, `project.svelte.ts`
- `AddRingSelect.svelte` or Settings
- `docs/DECISIONS.md`, `PRODUCT_SPEC.md` (optional recipes as secondary to generation knobs)

### Acceptance

- User can get a clave-like layer without placing steps, then still morph density.

### Out of scope

- Browsing Toussaint’s full catalog; a preset library.

---

## Slice 9 — Optional syncopation axis (P2, after hearing 1–4)

**Goal:** Only if role-Groove + swing are not “groovy” enough. A second morph toward weak-before-strong (LHL/Keith), targeting **medium** syncopation (Witek inverted-U), not maximum.

**User action:** a Syncopation knob or a Groove bipolar (even ↔ syncopated) **if** we retire role-cluster from the Groove label.

**Gate:** listen to Slices 1–4. Skip if default beats already feel useful.

### Work

- Invertible continuum like Groove: `syncResidual` or a second lerp pole `syncopatedStepsFromFree`.
- Cap the pole at medium syncopation (document target score range using Slice 0 metrics).
- Unit-step morph preference from `CONTROL_SYSTEM_RESEARCH.md` if drags feel jumpy.
- Same pin/Busy rules.

### Files

- `generator.ts`, `types.ts`, ControlBar (only if a new knob is approved)
- Tests: A→B→A; syncopationScore increases then plateaus; pins hold

---

## Slice 10 — Cross-ring complementarity (later)

**Goal:** Optional constraint: snare avoids kick steps; hats fill remaining tatums. Product currently says rings independent in v1.

**Gate:** explicit product decision. Do not start in the usefulness MVP.

### Work (when approved)

- Soft repulsion in `candidateScore` using other rings’ occupied displayed steps.
- Per-ring lock “ignore global / ignore others.”
- Tests: adding hat density prefers empty tatums; kick pin does not delete snare.

---

## Parallel UX: layer navigation and selection

**Done (2026-08-26)** with Slice 6. See DECISIONS Nav + D7.

- Enter/exit ring level without geometry jump (Done, tab re-click, Escape, empty stage — not ring body).
- Reserved control-dock height so object ↔ ring chrome does not shrink the circle.
- Documented in `DECISIONS.md` + `INTERACTION_MODEL.md`.

Slice 7 (direct rotate) can use the empty-arc click that Nav no longer steals for deselect.

---

## Explicitly not in this plan

| Item | Reason |
|---|---|
| Magenta MusicVAE / GrooVAE as live knobs | Breaks invertibility and causality |
| Independent loop lengths / phasing | v1 anti-goal |
| Melody, piano roll, timeline | Product invariants |
| Audiotool / Nexus | After rhythm UX is proven; MIDI capture is the stepping stone |
| Web MIDI hardware | Prototype plan Phase 1 exclusion |
| Recurrence / Bitwig-style operators | Later product question |
| Circle deformation | Forbidden |
| Adopting npm Euclidean as the generator | Oracles only (Slice 0) |
| More circular-sequencer competitor research | Closed |

---

## Suggested execution batches

Work is ordered for **audible usefulness first**, then export, then HCI.

| Batch | Slices | Rough intent |
|---|---|---|
| A | 0 | Foundation, no UX risk |
| B | 1, 2, 3 | Default beat sounds authored, not geometric |
| C | Nav (if needed), 4, 5 | Swing + MIDI — “I can use this next to a DAW” |
| D | 6, 7 | Circle as instrument |
| E | 8 | Faster musical starts |
| F | 9, 10 | Only after A–D are validated |

After Batch B, run the existing `UX_TEST_SCRIPT.md` plus: “Turn Groove up — did the snare stay on 2 and 4?” After Batch C: “Export MIDI and drop it on a drum rack.”

---

## Docs checklist (every slice)

1. State invariant + user action + preservation in the slice PR/commit message.
2. Tests for identity / invertibility / role behavior.
3. `DECISIONS.md` if semantics changed.
4. `ALGORITHM_SPEC.md` if the morph changed.
5. Do not expand `RESEARCH_REFERENCES.md` with more circular sequencers.

---

## First code to write

**Slice 0**, then **Slice 1**. Those two deliver the research report’s P0 without a new macro knob. Swing and MIDI are the first *features users can point at*; do not skip Batch B to get to them — MIDI of a geometrically even snare-on-1 is not useful.
