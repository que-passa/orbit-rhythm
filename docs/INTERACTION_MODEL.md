# Interaction Model

## 1. Interaction hierarchy

The product has three nested control levels.

### A. Whole object

Primary exploration surface for discovery:

- Busy / intensity (scale densities across rings, preserve relative roles)
- Groove / distribution (shared characteristic↔away morph; cluster pole is per-role; away is Euclidean only when it is a different necklace)
- Swing (shared 8th-note offbeat warp of authored phase; Rotate spins the result)
- Whole-object rotation (shared phase delta)
- Variation amount; dice fires Vary, refresh restores the mutate-chain anchor (both sit on the Vary knob)
- Global transport and tempo/cycle controls

Ring-level surgery is secondary to these macros.

### B. Ring

Selected-layer detail when one voice needs correction:

- Density
- Distribution
- Swing
- Rotation
- Meter / Sub (Follow global, or lock a local override)
- Variation

The user should usually create the rhythm at the object level first, then refine here.

### C. Hit

The correction/override level:

- position;
- velocity;
- chance;
- enabled state;
- add/remove.

The user should not need to edit every hit for the instrument to be useful.

## 2. Direct manipulation

Prefer direct manipulation where geometry maps naturally to musical meaning.

### Strong direct mappings

- drag hit clockwise/counterclockwise → change phase;
- rotate ring → rotate/phase-shift ring;
- hit brightness / tint → velocity;
- hit patterned fill → chance;
- click empty subdivision → add hit (provisional; test);
- modifier/secondary action on hit → remove hit (provisional; test).

### Controls that may remain explicit widgets

- Variation;
- probability mode/seed;
- sound assignment;
- global BPM;
- exact numeric resolution/density.

Do not force a cryptic gesture simply to keep controls “on the circle.”

## 3. Selection and inspectability

Global readability may require learning, but local inspectability must be immediate.

**Enter ring level:** layer tab, click a ring lane, click a hit, digits `1`–`n` (inner = 1), or Left/Right (also `[` / `]`) to cycle All ↔ inner → outer.

**Exit ring level:** click All, re-click the selected tab, Escape (clears hit first, then ring), or click empty stage — not a ring lane. Clicking a ring body never exits; it stays on that ring so the empty arc can later rotate. If Remove is armed (SURE?), the next exit/deselect cancels the confirm and keeps the ring selected.

**Continuity:** radii do not change on select. Selection is opacity and accent, not size. The top cycle header spans the full device width; BPM / Bars share the layer tabs’ left inset. The left layer rail has a reserved width below that header so object ↔ ring chrome cannot shrink the circle horizontally; the control dock and top cycle header keep reserved height so knobs cannot shrink it vertically. Mute (slashed speaker) and Remove (trash) overflow the rail and do not change its width.

When a user hovers or selects a ring/hit:

- highlight the corresponding inspector/sound/layer UI;
- show exact numeric values;
- show whether the event is generated or overridden;
- do not rely on hover for essential information—selection must work on touch.

## 4. Grid behavior

Default: snapping on.

A ring’s resolution defines valid event positions. Free timing can be enabled by explicitly disabling snapping.

When snapping is off:

- angular phase remains the timing representation;
- hit movement becomes continuous;
- existing snapped hits should not be destroyed;
- re-enabling snapping should quantize deliberately, not silently during unrelated edits.

## 5. Override semantics

A manual hit edit creates a pinned local exception.

Examples:

- drag generated event → pin position;
- edit velocity/chance → pin event/parameter;
- add event → manual/pinned;
- disable event → explicit override.

V1 may implement coarse “whole-hit pinned” semantics. A later version can track pinning per property if testing shows value.

### Preservation priority

When a generator control changes:

1. preserve explicit disabled/enabled overrides;
2. preserve pinned timing;
3. preserve manual velocity/chance;
4. preserve existing unpinned events when possible;
5. only then introduce/remove/move generated material.

## 6. Morphing expectations

Parameter changes should feel like continuous transformations of one object.

### Density

Change event count incrementally. Reducing density parks the least structurally important unpinned hit (weak/redundant vs. downbeat/role skeleton); restoring density pops parked identities LIFO before creating new ones.

### Distribution

Move unpinned events toward a new spacing regime with minimum necessary displacement.

UI Groove knobs present the complementary amount (`1 − distribution`): higher Groove → more characteristic for each voice (kick on strong beats, snare on backbeat, hats offbeat — not piled on the downbeat); storage remains evenness. Caption: even ↔ characteristic. The away pole is Euclidean only when that necklace differs from the role skeleton; otherwise it is a weak-before-strong displacement so Groove cannot collapse to Rotate.

### Meter / Sub (resolution)

Effective step count is derived from meter × subdivision × global bars. Changing those controls remaps normalized phases onto the new grid and solves collisions with minimal movement. Follow vs override is per ring.

### Variation

Bound number and displacement of mutated events.

### Rotation

Apply a global phase transform to the ring. It should not erase manual edits. It spins the **current** pattern (including swing) against the fixed 12 o’clock grid; it must not re-shuffle or re-groove hits as a function of the new angle.

### Swing

Delay or rush the authored pattern (phase 0 = beat 1). Every hit moves: downbeat least, other beats more, offbeat 8ths shuffle most. Rotation is applied after, so the feel travels with the pattern. Does not pin hits or rewrite authored phase. Object and ring knobs; label is Swing, not Groove.

## 7. Probability visualization

Requested mapping: **pattern fill**.

Open design questions:

- continuous hatch density vs. discrete probability bands;
- how to keep patterned fills legible on small ring cells;
- whether 100% should be solid and 0% outline-only;
- how selected/triggered state coexists with the pattern.

Velocity uses brightness / tint on a fixed-size pad so chance (pattern) and velocity do not compete for one channel. Generated hits start with metrical accent (downbeats brighter) plus a narrow seeded residual; manual velocity still pins.

## 8. Playback visualization

During playback:

- show a clear global phase/playhead;
- an event should visibly react when it actually fires;
- probability failures should ideally be understandable without excessive flashing;
- future possibility vs. realized event may later use subtle “ghost vs. solid” states.

The interface should help answer “why did I hear that?”

## 9. Adding rings

Default state: two rings.

On Add Ring:

1. choose the next useful percussion sound;
2. choose a complementary default resolution/density/rotation;
3. insert immediately into playback;
4. make the new ring selected/inspectable;
5. avoid requiring setup before sound is heard.

New rings **append** to `rings[]` (seeds stay stable). Layer tabs and radii follow kit role (kick inner … hat outer). The left rail stacks Add, then outer…inner, then **All** at the bottom (default). A snare added after a hat still sits between kick and hat.

## 10. Things to user-test rather than decide by theory

- click-to-add vs. double-click-to-add;
- remove gesture;
- whether direct ring rotation conflicts with hit dragging;
- whether velocity can be edited directly via radial drag/gesture or should stay in inspector;
- how many rings remain readable at desktop sizes;
- probability fill vocabulary;
- whether users understand pinned overrides without explicit technical labels;
- whether Distribution is musically intelligible as one continuous control.
