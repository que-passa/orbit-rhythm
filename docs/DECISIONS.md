# Product Decisions Log

These decisions come from the discovery interview and should be treated as current product intent.

## Confirmed

- Primary goal: create conditions and discover outcomes, but conditions must be granular and precise.
- Product should feel like an instrument more than a conventional sequencer/editor.
- Desired visual language: concentric circular object similar in spirit to Native Instruments Circular.
- Desired feeling: manipulating one evolving musical object.
- Circle remains a 1:1 circle; arbitrary deformation/stretching is undesirable.
- Users can drag, add, remove, reposition, and alter events.
- Angular position means time/phase.
- BPM is global.
- Every ring completes one revolution in the same global duration.
- Each ring can have its own subdivision count/resolution, either by following the global meter frame or via a local meter/subdivision override.
- Events snap to subdivisions by default; free timing can exist as a grid-off mode.
- Hit-level v1 properties: velocity and chance.
- Velocity visual encoding: brightness + subtle color tint on a fixed-size lit pad (supersedes hit size / radial thickness).
- Chance visual encoding: pattern fill.
- Melody/pitch is not part of the current prototype direction.
- Audiotool integration/export is deferred until the interaction is proven fun/useful.
- Start with two rings.
- Rings can be added/removed freely.
- New rings should arrive with useful sounds and useful patterns.
- Ring-level generation is desired; user should not need to touch every step.
- Core ring controls: Density, Distribution, Rotation, Meter/Sub (inherit or override), Variation.
- Manual edits should be preserved when generator settings change.
- Density and resolution/grid changes should preserve the current feel/structure.
- Variation is bounded mutation, not full regeneration.
- Playback is continuous while editing, with explicit stop.
- Probability has random mode by default and deterministic seeded mode for reproducibility/export.
- Rings remain independent in v1; cross-ring conditional logic is later.
- Global whole-object controls sound useful but are not mandatory for the first prototype.

## Usability decisions (2026-08-22)

- Over-constrained density keeps pinned hits and surfaces a visible constraint badge (`requested` vs `keeping`).
- Distribution control uses local morphing; it must not reshuffle the whole unpinned pattern on tiny moves.
- Variation amount only configures Mutate once; it does not alter density placement scoring.
- Resolution collisions (including pinned–pinned) nudge later claimants to the nearest free step so stacked triggers do not double-fire.
- Click near a ring selects it; click near a subdivision adds a hit; drag pins only after a small movement threshold.
- BPM / cycle-length changes while playing resync transport to preserve musical phase; Stop silences scheduled voices.
- Hits are subdivision **cells** (annular segments on the ring grid), not dots at a phase point. Velocity → brightness / warm tint on a fixed-size pad with a soft center light; chance → pattern fill overlay; pin → outline treatment.
- Hit pads fill each subdivision cell (slightly inset), not a velocity-scaled inner strip.
- The subdivision grid is locked to the global cycle: beat 1 / step 0 is **centered** on phase 0 (12 o’clock). Ring rotation offsets hits within that fixed grid; it does not spin the grid itself.
- Ring `rotation` is a **continuous phase** in `[0,1)` (`displayedPhase = wrap(swungPhase + rotation)`), not an integer step count. Global/layer Rotate update every drag sample with no step dead zone; audio horizon invalidates so mid-drag shifts are audible. Inspector is not remounted on rotate gesture end.
- Transport: Play/Stop lives in the circle hub; BPM is shown once beneath it (click to type, drag vertically to scrub). Ring parameters use vertical-drag knobs rather than sliders.
- Playhead has two coordinated cues on the outermost ring’s resolution grid: (1) a **stepped outer-rim arc marker** outside the rings highlighting the active cell; (2) the **hub play/stop button’s outer rim** as a stepped cumulative progress ring flush with the hub face, filling from the visual start of step 0 (half a cell before 12 o’clock) through the end of the current step (unplayed remainder stays as a faint track). Both use lifted background neutrals, not the accent color. No separate cycle-zero tick (phase 0 remains structural; strong subdivision cells still mark beat boundaries).
- UI chrome targets a VST/plugin device panel (full-viewport device surface). The top cycle header spans the full device width. A left layer rail (Add, rings, All) steals a reserved column *below* that header; the orbit and knobs are centered in the remaining width. Settings sits at the bottom-right of that main column. BPM / Bars and the layer tabs share `--chrome-left-inset`.
- Rings support mute: muted rings skip audio scheduling and render dimmed; mute sits to the right of each layer tab and does not widen the rail.

## Interaction hierarchy (2026-08-22, updated 2026-08-23)

- **Two-level navigation:** object level (default) vs ring level. No ring is selected by default.
- **Object level:** `selectedRingId === null`. Whole-object macros (Busy / Groove / Swing / Rotate / Vary + Mutate all) and top project fields are shown. Ring selection chrome is inactive; all rings read equally.
- **Ring level:** selecting a ring (tab, ring click, or hit) shows that ring’s controls and **hides** object macros / top project fields. Selection tint applies only here.
- Exit ring level via re-clicking the selected ring tab, Escape, or clicking empty stage space (not on a ring).
- Global Busy scales ring densities while preserving relative fill roles (kick stays sparser than hats).
- Global Busy is **absolute and reversible**: each ring stores `busyAnchor` (density at Busy=1). Busy sets `density = max(1, round(busyAnchor × intensity))` and **morphs** via `reconcileDensity` (park unpinned hits into `latentHits`, restore LIFO on densify). Rematerialize-from-pins is not used for exploration.
- Global Busy never collapses a ring to zero hits; silence is Mute (or explicit layer Density 0), not an exploration endpoint.
- Global Groove writes the same Distribution to every ring and applies an **invertible characteristic↔away continuum** (`phase = lerp(cluster, away, distribution) + grooveResidual`). Away is Euclidean only when that necklace differs from the role skeleton; otherwise it is weak-before-strong displacement. Each ring’s cluster pole is kit-role specific (D1). A→B→A restores; Mutate/drag residuals survive. Pins stay fixed.
- **Groove UI polarity (2026-08-23, cluster meaning 2026-08-26):** Storage `distribution` remains evenness (`1` = away pole, `0` = characteristic / role-cluster). Object and layer Groove knobs show `grooveAmount = 1 − distribution` so higher Groove = more characteristic. Default kick/snare profiles start at the characteristic pole (`distribution = 0`, `rotation = 0`) so Play is a beat without a snare rotation hack. Hat stays near even. Caption: “even ↔ characteristic”.
- Global Rotate applies the same continuous cycle-phase delta to every ring so relative ring offsets survive; phase is float `[0,1)`, not quantized steps.
- Global Vary sets every ring’s variation amount; Mutate all runs bounded variation on all rings.
- **Mutate is gated and reversible (one level):** each Mutate/Mutate all snapshots the ring pattern first; **Undo** restores that snapshot. Vary remains amount-only; a live hint shows approximate `hits · ±steps` for the next press.
- This elevates PRODUCT_SPEC §14 macros from “later” to Phase 1, because discovery must precede layer surgery.

## Navigation & selection (2026-08-26, Nav)

Locked before Slice 6 / Slice 7. Replaces the open “next fix” on layer affordances.

- **Enter ring level:** layer tab, click a ring lane, click a hit, digit `1`–`n` (inner = 1), or Left/Right (or `[` / `]`) to cycle All ↔ inner → outer. From All, Left/Right selects the outermost/innermost tab.
- **Exit ring level:** click All, re-click the selected tab, Escape (hit first, then ring), or click empty stage (not on a ring lane). Ring-body click never exits — it stays on that ring (and selects a hit if one occupies the cell). This keeps the empty arc free for Slice 7 rotate. **Done was removed (2026-08-26)** as redundant navigation chrome.
- **Visual continuity:** ring radii and lane thickness do **not** change on select. Geometry may reflow only when ring *count* changes. Selection chrome is opacity / accent, not size. Layer tabs are always circular dial-style controls (label inside, fixed size). Unselected tabs fill the inner disc with a dark ring-accent tint and hide the ring; selection reveals the full accent ring rather than resizing the tab. Mute (slashed speaker; muted vs live is color, not a second glyph) and Remove (trash can, typed SURE? confirm) are overlaid to the right of the tab and must not change rail width. While SURE? is showing, the next deselect (re-click tab, All, Escape, empty stage / outside click) cancels the confirm and keeps the ring selected. Add above the stack is a plus.
- **Vary module:** dice fires the current Vary amount; refresh restores the mutate-chain anchor. Both sit flush to the right of the Vary dial so they are not read as row-wide commands.
- **Reserved chrome:** top cycle header spans the full device width and keeps a fixed min-height (BPM / Bars stay; Meter / Sub / Trip become ring-scoped, they do not hide). `--chrome-left-inset` is the shared left edge for BPM / Bars and the layer tabs. `--layer-rail-width` reserves the left column below the header; `--control-dock-height` keeps object vs ring knobs from shrinking the circle. Orbit and knobs center in the remaining width.
- **Close concentric lanes:** pointer picking uses laid-out radii; the selected ring stays sticky while the pointer remains in its lane (plus a small pick pad).

**D7 — Ring layout (2026-08-26, Slice 6; tabs 2026-08-26, rail 2026-08-26):** Radii **and layer tabs** follow kit-role rank inner → outer: kick, tom, snare, clap, rim, hat. The left rail places **All** at the bottom (object level, default), then inner…outer upward, with Add above the stack. Ties break by add-order. `rings[]` stays add-order for seeds and hit identity. Live density/resolution must not reshuffle lanes. A snare added after a hat still sits (and tabs) between kick and hat.

## Persistent / repeatable exploration (2026-08-22)

**Decision:** Persistent and repeatable behavior is a **first-class product invariant**, not an implementation nicety. It is required before meaningful generator quality evaluation and tuning.

### Contract (normative)

1. **Configuration identity:** Given the same project configuration and seed, the generator must produce the same pattern (phases, velocities, chances, and stable hit correspondence). Exception: `probabilityMode === "random"` for live chance realization only.
2. **Exploration invertibility:** Primary macros (especially Busy) must morph the current rhythm object. Returning a control to a prior value with other settings unchanged must restore that groove dimension — not a rematerialized cousin with new identities/velocities.
3. **Authored unpinned state is durable** until the user explicitly resets/mutates. Mutate, Groove morphs, and manual unpinned edits must not be silently discarded by Busy.
4. **Seeded probability is necessary but not sufficient.** Deterministic chance does not forgive rebuild-on-drag generation.

### Implications for the application (verified gaps as of 2026-08-22)

| Area | Implication |
|---|---|
| **Busy** | Invertible morph via `reconcileDensity` + `latentHits` (implemented). Absolute density from `busyAnchor × intensity` retained. |
| **Hit identity** | Stable `hit-${ringId}-${hitSeq}`; surviving/restored hits keep ids and velocities. |
| **Velocity / attributes** | Preserved on park/restore. New hits use metrical `baseVelocityFromWeight` plus a narrow `deterministic01(seed, ringId, step, "velocity")` residual (Slice 2). Shared `ringSeed(seed, index)`. |
| **Groove** | Invertible continuum + `grooveResidual` (implemented). Cluster pole is role-metrical (Slice 1). Away pole uses Euclidean only when it is a different interval necklace; otherwise weak-before-strong. Snapped rings resolve unique steps. |
| **Rotate** | Non-destructive continuous phase delta — reference implementation. |
| **Vary** | Amount only; does not rewrite the pattern (Mutate all is explicit/gated). |
| **State model** | Live `hits` + `latentHits` are canonical authored pattern state under exploration. |
| **Testing / evaluation** | Golden Busy round-trips assert ids + velocities + phases; include Mutate/Groove cases. |
| **UX copy** | Explicit Reset / New pattern remains the only destructive regenerate; exploration knobs must not behave like hidden reset. |

### Relationship to prior Busy decision

The earlier “absolute Busy via `busyAnchor` + rematerialize” decision fixed **density-count path hysteresis** but violated persistence. **Superseded (2026-08-22 implementation):** Busy now uses `reconcileDensity` with `latentHits` LIFO park/restore. Absolute `busyAnchor × intensity` density mapping is kept; rematerialization is reserved for explicit destructive rebuild (`materializeDensity`).

### Research posture

Prefer algorithms with **closed-form or unit-step invertible morphs** (Euclidean/maximally-even endpoints, gap-vector interpolation, edit/swap-distance–bounded moves). Treat opaque stochastic search (e.g. genetic algorithms) as optional variation tools, not as the primary live-knob model.

## Provisional / must test

- Click empty subdivision to add a hit.
- Modifier/secondary action to remove a hit.
- Exact semantics of Distribution.
- Exact direct gesture for velocity/chance editing.
- How pinned state is indicated.
- Whether pinning is per-hit or per-property.
- Max practical number of rings.

## Meter frame (2026-08-23)

**Decision:** Replace free-floating `beatsPerCycle` + absolute ring Resolution with a musical meter frame.

### Global (shared cycle)

- `beatsPerBar` — time-signature numerator (denominator fixed `/4` in v1).
- `subdivision` — steps per beat (`2`=8th, `4`=16th, `8`=32nd).
- `bars` — how many bars one revolution represents (`1`, `2`, `4`).

Cycle duration = `(60/BPM) × beatsPerBar × bars`.  
Default grid steps = `beatsPerBar × subdivision × bars` (defaults: 4/4 · 16th · 1 bar → 16 steps).

### Per-ring inheritance

- Each ring stores `beatsPerBar: number | null` and `subdivision: Subdivision | null`.
- `null` = follow global; a concrete value = override that field only.
- `bars` is always global (shared revolution length).
- Overridden fields do not rewrite when the matching global control changes; clearing an override re-syncs to the current global and morphs via `changeResolution`.
- Effective ring resolution is derived and cached; do not expose a free absolute Resol knob.
- A ring meter override (e.g. 3/4 inside global 4/4) is polymeter inside the shared cycle — not an independent loop length.
- **Fill preservation on grid retarget (2026-08-23):** when Bars / Meter / Sub (or a ring override) changes `resolution`, scale `density` and `busyAnchor` by `newResolution / oldResolution` so Busy 100% keeps the same fill fraction on the longer/shorter grid, then morph hits via `reconcileDensity`. Absolute hit count is not frozen across bar-length changes.

This closes the provisional question “formal time signature vs beats per cycle” in favor of meter + subdivision + bars, with ring-level inherit/override.

## UI framework migration (2026-08-25)

**Decision:** Migrate the prototype UI from imperative Vite + TypeScript DOM (`src/main.ts` string templates) to **Svelte 5 (runes)** as a **Vite SPA** via `@sveltejs/vite-plugin-svelte`. Do **not** adopt SvelteKit for this migration (no routes/SSR needed; keep `127.0.0.1:5173` for future Audiotool OAuth).

**Constraints:**

- Domain (`generator`, meter, prng, types) and `AudioEngine` remain framework-agnostic plain TypeScript.
- Same configuration ⇒ same result and all musical/interaction decisions above must not change during the port.
- Playhead/`requestAnimationFrame` must stay a visual clock, not a driver of full reactive rebuilds.
- Target current latest Svelte 5 + compatible Vite 8 / plugin 7 (fallback: Vite 7 + plugin 6.2.x if needed).

**Execution:** Multi-session plan in [`docs/SVELTE_MIGRATION_PLAN.md`](SVELTE_MIGRATION_PLAN.md). This is an engineering maintainability decision, not a product-feature milestone — but once started, finish before large new UI features land on the imperative shell.

### Migration completed (2026-08-25)

The plan is **Status: Completed**. Imperative string-template UI (`legacy-ui.ts`) is removed. `src/main.ts` only mounts `App.svelte`.

**Reactivity / timing decisions locked in the port:**

- `ProjectController.state` uses **`$state.raw`** with immutable reassignment so generator/audio always see plain objects (never deep proxies).
- `AudioEngine` is constructed with `() => getSnapshot()` (plain `ProjectState`).
- Playhead phase is **not** stored in project `$state`. `OrbitStage` rAF updates playhead path `d` and hub `--hub-progress` imperatively.
- Inspectors must **not** remount on Rotate gesture end (no `{#key}` on rotation); mid-drag knob updates reassign state without tearing down the control dock.
- UI components call `ProjectController` commands; they do not reimplement generator morphs.

## Musical usefulness locks (2026-08-26)

Locked at the start of [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) Slice 0, before helper code. These are product law for the usefulness pass. D7 is locked with Slice 6 (see Navigation & selection).

**D1 — Groove cluster pole:** Keep one Groove knob. Characteristic pole = role-ranked k-set on free steps. Away pole (`distribution = 1`) = Euclidean on free steps **only when that set is a different interval necklace** from the role skeleton (aligned so the first onset occupies the first free step). **If Euclidean is a rotation of the role skeleton** (same wrapping IOIs — snare 2-and-4 vs 1-and-3, hat 4-and necklace vs beats, kick 4-on-the-floor vs `E(4,16)`), the away pole is weak-before-strong: keep the strongest half of the cluster, anticipate the rest by an 8th (binary) or one tatum (triplet), falling back to one tatum when that 8th would stay on the cluster lattice. Set-equality is not enough; necklace-equality is the test. Groove must change inter-onset distances whenever a different k-set exists (`2 ≤ k ≤ n−2`). Full grid / all-pinned / a lone hit may still be constrained. The cluster pole is **kit-role metrical targets**, not “all hits toward 12 o’clock”:

- kick → strong beats (bar downbeat highest);
- snare / clap → backbeat;
- hats → even / offbeat fill (must not collapse onto step 0);
- tom → downbeats of the ring’s effective meter;
- rim → offbeat “and”s.

Downbeat-distance ranking is fallback only for an unknown sound. Storage `distribution` remains evenness (`1` = away pole, `0` = characteristic / role-cluster). UI Groove polarity is unchanged (`grooveAmount = 1 − distribution`). Default kick/snare use this characteristic pole at `rotation = 0`.

**D2 — Groove label fallback:** If users still hear “Groove” as DAW swing after D1, rename the knob to **Feel** (even ↔ characteristic). Do not reuse “Groove” for swing (Slice 4 / D5). No rename in Slice 0–1.

**D3 — Role weights are soft scores:** Pins always win. Never refuse a density target because a preferred role slot is occupied — fall back to the next-best free step (same over-constrained pattern as the Density badge).

**D4 — Global macros vs roles:** Global Groove still writes one evenness / `distribution` value to every ring; each ring’s cluster pole is role-specific. Busy stays fill-ratio scaling via `busyAnchor`.

**D8 — Path independence:** Level C (knob-order independence) is **not required** for these slices. Level A (pure mapping) and Level B (invertible morphs) remain the contract. This closes OPEN_QUESTIONS item 8 for v1 usefulness work.

### Metrical velocity and density park (2026-08-26, Slices 2–3)

- **Generated velocity** is an accent hierarchy, not a random brightness. New hits (density growth, new ring, Reset/`materializeDensity`) take velocity from metric weight plus a narrow seeded residual. Existing hit velocities are identity attributes: Groove/Busy/Rotate/Mutate must not rewrite them. Manual velocity still pins.
- **Density reduction** parks the least structurally important *unpinned* hit: nearest-neighbor crowding + metric weight + role fit (a snare on the backbeat is expensive to remove). Restore remains **LIFO** of the parked identities — invertibility is by construction, not by rematerializing. Pins are never auto-parked.

**D5 — Swing (2026-08-26, composition 2026-08-26):** Object + ring **Swing** knobs. Per-ring `swing ∈ [-1, 1]`, default 0. Object Swing applies the same **delta** to every ring (Rotate-class), then clamps. Label is **Swing**, never Groove.

- **8th-note swing** of authored phase (phase 0 = beat 1 of the pattern). Positive delays; negative rushes. **Every onset moves** when swing ≠ 0: cycle downbeat least, other beat onsets more, offbeat 8ths most. A layer with only on-beats (4-on-the-floor) must still change shape, not stay silent and not rigid-rotate.
- `displayedPhase = wrap(hit.phase + swingOffset(hit.phase, swing, beatsPerCycle) + rotation)`. Authored `hit.phase` is not rewritten. Groove / Density / Mutate stay in unswung space.
- **Rotate after swing:** spinning the object must move the already-shuffled figure as a rigid pattern. Re-evaluating swing on rotated phase against 12 o’clock reshaped intervals while dragging Rotate and is not allowed.
- v1 is 8th-note (not 16th) so default hat 8ths/offbeats actually shuffle. A 16th-note mode can land later without renaming this knob.

**D6 — MIDI cycle capture (2026-08-26):** Settings **Export MIDI** downloads one realized cycle as a Standard MIDI File. Chance is resolved with the current `probabilityMode` (seeded: canonical `cycleIndex` 0; random: this click’s draw). GM percussion on channel 10: kick 36, snare 38, closed hat 42, clap 39, tom 45, rim 37. Muted rings, disabled hits, and chance 0 are omitted. Capture does not mutate project state. No Web MIDI hardware, no Audiotool.
