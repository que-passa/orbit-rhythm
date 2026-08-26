# Product Specification

## 1. Product definition

A browser-based, continuously playable **generative circular rhythm instrument**. The user shapes concentric rhythmic layers using a small vocabulary of musical rules. Generated hits remain visible and directly editable, allowing precise local authorship without abandoning the generator.

This is intentionally not framed as a sequencer first. The desired feeling is closer to manipulating one evolving musical object/instrument.

## 2. Product goal

Enable users to create precise, interesting percussion rhythms through **conditions and constraints**, not by manually touching every step.

The user should be able to discover unexpected results while retaining enough control that the outcome feels authored rather than random.

## 3. Design lineage

The closest visual/experiential reference is Native Instruments **Circular**: concentric circular layers and the feeling of one evolving object. However, this project should differ at the interaction model level:

- the circle should remain a primary editing surface rather than collapsing into a conventional linear editor for precision work;
- generation should be live and structural;
- individual generated hits should remain directly editable;
- local edits should coexist with the generative rules instead of replacing them.

See `RESEARCH_REFERENCES.md` for verified references.

## 4. Core spatial model

### Global

- **BPM** is global.
- One **global cycle** maps to one full 360° revolution.
- All rings complete the revolution in the same cycle duration.
- Global musical framing is **meter** (`beatsPerBar`, denominator fixed `/4`), **subdivision** (8th / 16th / 32nd), and **bars** (how many bars the circle represents). Cycle length = bars × beatsPerBar quarter-notes at BPM.

### Ring

Each ring is one rhythmic layer.

Each ring can have its own:

- meter and/or subdivision **override** (or inherit the global frame);
- derived resolution (step count) from effective meter × subdivision × global bars;
- density;
- distribution;
- rotation;
- variation;
- sound assignment;
- grid snapping on/off.

Independent ring loop lengths are intentionally excluded from v1. A ring meter override changes that ring’s step/accent grid inside the shared revolution (polymeter-style).

### Hit

A hit has:

- phase / angular position;
- velocity;
- chance;
- enabled/disabled state;
- generated/manual provenance;
- pinned/override state.

Visual encoding:

- angular position → timing/phase;
- marker brightness / tint → velocity;
- marker fill pattern → chance;
- selection/override state → separate visual treatment.

## 5. Ring-level generator vocabulary

### Density

...

### Distribution / Groove

Controls spacing on an invertible characteristic↔away continuum.

- Storage `distribution = 1`: away pole — maximally even (Euclidean on free steps) **when that necklace differs from the role skeleton**; otherwise a weak-before-strong displacement of the cluster (not a rotation of the same IOIs)
- Storage `distribution = 0`: characteristic for the ring’s kit role (kick → strong beats, snare/clap → backbeat, hats → offbeat fill) — **not** “everyone toward 12 o’clock”
- Intermediate values lerp along that continuum
- **UI Groove amount** is inverted for musical metaphor: `grooveAmount = 1 − distribution` (0% = even/away, 100% = characteristic). Layer and object Groove knobs share this polarity.
- Default kick/snare start at the characteristic pole with `rotation = 0` so Rotate is a pure phase offset
- Each unpinned hit stores `grooveResidual` so authored deviations (Mutate, drag) survive A→B→A
- Pinned hits are fixed constraints
- Groove must change inter-onset distances whenever a different k-set exists; Rotate is a separate control

Small Groove moves must not reshuffle identities; returning to a prior value restores that pattern.

### Rotation

Phase offset around the cycle.

This has a direct 1:1 geometric mapping and should be directly manipulable on the circle.

### Resolution (derived)

Number of subdivision positions on the ring, derived from effective meter × subdivision × global bars.

Changing meter, subdivision, or bars re-derives resolution and should preserve perceptual/temporal shape by re-quantizing existing events onto the new grid. Rings may override meter and/or subdivision while still sharing the global cycle length.

### Variation

Bounded mutation of the current pattern.

Small variation:

- few events move;
- movements are short;
- pinned events do not move.

Large variation:

- more unpinned events can move;
- movements can be larger;
- density/resolution/rotation context and manual overrides remain intact.

Variation is not equivalent to “randomize everything.”

## 6. Manual overrides

Generated hits are never untouchable.

The user can:

- drag a hit around the ring;
- add a hit;
- remove a hit;
- explicitly disable/enable a hit;
- override velocity;
- override chance.

A manual edit pins that hit. Subsequent generator changes should treat pinned hits as constraints and reorganize unpinned material around them where possible.

The system should make the distinction between generated state and manual exception understandable, without making the UI feel technical.

## 7. Persistent and repeatable exploration (product invariant)

This is an **explorative rhythm instrument**. Exploration is only useful for judging and tuning the generator if behavior is **persistent and repeatable**.

### Core contract

**Same configuration ⇒ same result**, given the same seed and overall settings.

“Configuration” means the full musical recipe the user can inspect and restore: global macros, per-ring generator parameters, pinned/manual overrides, seed, and the authored live hit set (when hits are part of the working pattern rather than purely derived).

“Same result” means the same audible/visible pattern: onset phases, velocities, chances, and stable correspondence of hits — not merely “about the same density.”

### Exploration persistence

Whole-object and ring controls must **morph a stable rhythm object**, not throw away the working pattern and rebuild a cousin.

Returning a control to a previous value while other settings are unchanged must restore that dimension of the previous groove. Reversible exploration is required for evaluation, A/B comparison, and musical trust.

### Explicit exception

**Random** probability mode may vary realization per cycle. All other generation and morphing must remain deterministic. Prefer **seeded** mode when judging generator quality.

### Why this is non-optional for MVP evaluation

Without persistence/repeatability, Busy/Groove/Mutate feedback cannot be attributed to algorithm quality versus accidental rebuild noise. Generator tuning must not begin until this contract holds for the primary macros.

See `docs/ALGORITHM_SPEC.md` (reproducibility contract) and `docs/DECISIONS.md` (2026-08-22 persistence decision).

## 8. Probability

Two modes:

### Random mode — default

Chance is evaluated unpredictably each cycle/event.

### Seeded mode

Chance uses deterministic pseudo-randomness. Given the same state, seed, and playback origin, the same event realization should recur.

This is intended to support later capture/export and reproducibility. It is **necessary but not sufficient**: seeded chance alone does not make exploration knobs persistent if those knobs rematerialize patterns.

Seeded probability is distinct from recurrence rules such as “every second loop.” Recurrence is a potential future feature.

## 9. Playback

- playback is continuous while editing;
- user can start/stop transport;
- changes should be audible as soon as reasonably possible;
- no separate “apply changes” mode;
- live probability should resolve at playback time;
- the playhead/phase should be visible on the circle.

## 10. Rings

- start with **2** rings;
- rings can be added and removed freely;
- a new ring receives a useful default sound and useful generated pattern;
- adding a ring should feel like adding a new musical participant, not an empty track.

## 11. Sound for prototype

The concept should be validated without Audiotool integration.

Use:

- a small curated percussion sound set, or
- synthetic Web Audio percussion, or
- license-safe individual samples.

Sound quality should be sufficient to judge rhythm and groove but is not a sound-design project.

## 12. Audiotool integration

Future phase only.

The product should first prove:

1. it is fun to manipulate;
2. it creates interesting results;
3. users understand generation + overrides;
4. the circular model remains usable under precision edits.

Once proven, investigate export/write into Audiotool projects through the Nexus SDK. See `FUTURE_AUDIOTOOL.md`.

## 13. Melody/pitch

Out of scope for the rhythm MVP. Do not force pitch into the circular data model before Audiotool/export semantics and the rhythm UX are proven.

## 14. Global performance controls

Primary exploration surface for the interaction prototype (elevated from “later” after UX feedback: layer-first UI blocked discovery).

Required macros:

- overall density/intensity (**Busy**) — scales rings while preserving relative roles;
- overall distribution (**Groove**) — shared even↔characteristic morph (per-role cluster pole);
- whole-object rotation — shared cycle-phase delta;
- overall variation + **Mutate all**.

Optional later:

- simplify ↔ intensify as a named gesture;
- global probability modifier.

These reinforce the feeling that all rings are one instrument. Per-ring controls remain available as selected-layer detail.

## 15. Explicit anti-goals

Do not drift into:

- a conventional step editor arranged in a circle;
- a piano roll;
- a timeline/arranger;
- “AI generate beat” with opaque causality;
- destructive randomization;
- clear-and-regenerate exploration knobs that break “same configuration ⇒ same result”;
- arbitrary circle deformation;
- a modular patching environment;
- a deep sample editor before the rhythm interaction is validated.

## 16. MVP success criteria

A new user should be able to:

1. press Play and hear a coherent two-ring beat immediately;
2. change one ring’s density and understand/hear what changed;
3. rotate a ring and hear/see the phase change;
4. change ring resolution without losing the recognizable pattern;
5. use variation to explore without losing all prior structure;
6. drag one generated hit elsewhere and have that edit survive later generation changes;
7. change hit velocity and chance and understand the visual encoding;
8. add a new ring and immediately get a musically useful contribution;
9. stop playback;
10. describe the experience as manipulating a rhythmic object rather than programming a step grid;
11. return Busy (and other primary macros) to a previous value and hear the same groove again (seeded mode; other settings unchanged).
