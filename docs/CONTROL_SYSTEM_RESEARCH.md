# Control System Research — Continuous Rhythm Exploration

Checked / drafted: 2026-08-22.

Distinguishes **source facts**, **codebase diagnosis**, and **project recommendations**.

## 1. User symptom (project)

Continuous knob drags (especially Rotate) do not feel like continuous musical change. Impact often appears only near the end of a gesture and does not feel like rotation of a rhythmic object.

## 2. Codebase diagnosis (verified in `src/`)

### 2.1 Rotate is discrete under a continuous UI

- Ring `rotation` is an **integer step count** (`0 … resolution-1`).
- Global Rotate stores a continuous `[0,1)` macro, then applies:

  `deltaSteps = round(deltaPhase * ring.resolution)`

- For resolution 16, phase deltas smaller than ~½ step produce **`deltaSteps === 0`** → no visual/audio change.
- Result: long “dead zones” while dragging, then a sudden step jump. That matches the reported feeling.

### 2.2 Gesture end rebuilds the inspector

Knob `pointerup` calls `applyKnobValue(..., commitInspector: true)` → `refreshInspector()`, which remounts the control bar. That can add a second “something happened at the end” sensation even when mid-drag updates ran.

### 2.3 Geometric mapping is missing

Product spec: rotation has a 1:1 geometric mapping and should be directly manipulable on the circle. Current Rotate is a **vertical drag knob**, so continuous motion is not mapped to angular phase.

### 2.4 Other macros are also event-sparse

| Control | Continuity today | Why it feels weak |
|---|---|---|
| Busy | Density is integer; scale-rounding | Many pixel deltas → 0 hit changes |
| Groove | `morphDistribution` local ±2 step search | Small moves often no-op; not a true continuum |
| Vary | Amount only | No live effect until Mutate |
| Rotate | Integer / rounded steps | Dead zones + jumps |

**Inference:** The UI advertises continuous exploration; the generator mostly emits **sparse discrete events**. Continuity of the pointer ≠ continuity of the rhythm space.

## 3. External references (verified behavior)

### 3.1 Torso T-1 — Pulses + Rotate

Primary docs (checked 2026-08-22):

- https://docs.torsoelectronics.com/t1/parameter-reference/shape/pulses-rotate/
- https://docs.torsoelectronics.com/t1/core-concepts/euclidean-rhythms/

**Facts:**

- Pulses = how many triggers, distributed with Euclidean logic across Steps.
- Rotate shifts the pattern within active steps **without changing internal structure**.
- Encoder turn for Pulses changes count immediately; CTRL+Pulses rotates by structure-preserving shifts.
- Manual pulse placement coexists with generation.

**Why it matters:** Professional “perform the generator” feel comes from **every control tick changing the audible structure in a predictable way**, not from continuous floats that mostly no-op.

### 3.2 Euclidean / maximally-even research

Primary:

- Toussaint, Bridges 2005: https://www.archive.bridgesmathart.org/2005/bridges2005-47.html
- Demaine et al.: https://arxiv.org/abs/0705.4085

**Facts:** Fixed onset count distributed as evenly as possible on a cycle; rotation of that necklace is a first-class musical operation.

### 3.3 Even ↔ uneven interpolation experiments

Secondary engineering write-up (checked 2026-08-22):

- https://pv.wtf/posts/euclidean-rhythms

**Facts established by that write-up (author’s experiments, not peer-reviewed):**

- Interpolating Euclidean ↔ anti-Euclidean / clustered patterns.
- Key feel insight: constrain interpolation so it **moves only one hit at a time**.
- Density modulation over time + distance-from-Euclidean as performable axes.
- Pure geometric “pretty on a circle” mappings can still sound dull.

**Inference for us:** Groove should be a **path in rhythm space with unit-step morphs**, not a score that occasionally nudges.

### 3.4 Ableton Live 12 Rhythm / Euclidean MIDI tools

Already in `RESEARCH_REFERENCES.md`: Steps, Density/Pattern, Shift/rotation as first-class generator parameters accepted by pro users.

## 4. Design principle: two kinds of continuity

Borrowing from HCI + the above systems, split controls into:

### A. Continuous transforms (must update every drag sample)

Properties where intermediate values are musically meaningful:

- **Phase / Rotate** as continuous offset in `[0,1)` (or degrees), applied as `displayedPhase = wrap(phase + offset)` without requiring integer steps.
- Optional later: swing, microtiming, global probability depth.

**Rule:** Pointer motion → immediate visual motion of hits + immediate scheduling change. Quantization of *hits to grid* is separate from the *rotation transform*.

### B. Structural morphs (discrete but never silent)

Properties that change pattern topology (onset count / spacing class):

- Busy / Pulses / Density
- Groove / evenness

**Rule:** Use an **accumulator**. Map continuous drag to a stream of atomic musical events:

- +1 / −1 pulse (best-next / least-redundant, pins preserved)
- move exactly one unpinned hit by one step toward the Groove target

Every audible tick of the control must produce ≥1 structural change when past a threshold — no long dead zones.

### C. Gated mutation (explicit)

Variation amount configures a Mutate action (current model is fine), or a slow continuous “wander” with an explicit engage gesture. Do not pretend Vary is continuous if it only stores a number.

## 5. Recommended control system (project proposal)

### 5.1 Rotate — fix first (highest causality win)

1. Store `rotationPhase ∈ [0,1)` (float) per ring, or keep steps but add continuous `phaseOffset`.
2. Global Rotate sets/adds continuous cycle phase; visuals and audio follow every pointer sample.
3. Prefer **direct circular drag** on the object (spec canonical mapping); knobs become numeric mirrors.
4. Do **not** remount the inspector on every commit during drag; patch values in place (already partly true mid-drag).

Expected feel: dragging Rotate literally spins the groove against the fixed grid (grid stays at 12 o’clock per DECISIONS).

### 5.2 Busy — pulse accumulator

1. Drag accumulates `Δ` fill.
2. When `|Δ|` crosses one pulse quantum, add/remove one hit on the least/most filled ring (or all rings with per-ring quotas), then clear that quantum from the accumulator.
3. Floor ≥1 hit/ring (already decided).

Expected feel: Busy is a continuous “open/close the faucet” of onsets, each click of the faucet audible.

### 5.3 Groove — Euclidean continuum with unit morphs

Replace opportunistic local search with:

1. Target pattern at parameter `t`: interpolate gap vector between maximally-even (Euclidean) and a clustered / anti-even pole (research A/B).
2. Current pattern morphs toward target by moving **at most one unpinned hit per quantum** (pv.wtf insight + our preservation rules).
3. Pins are hard constraints; over-constrained Groove shows badge like density.

Expected feel: Groove carves even ↔ syncopated without reshuffling.

### 5.4 Object-level vocabulary (keep small)

Suggested primary strip:

| Control | Type | Continuity contract |
|---|---|---|
| Busy | Structural | 1 audible pulse event per quantum |
| Groove | Structural | 1 hit-step morph per quantum |
| Rotate | Transform | Continuous phase, every sample |
| Mutate | Gated | Explicit press (Vary = amount) |

Drop the illusion that Vary is a live morph until a wander mode exists.

### 5.5 Interaction surface priority

1. Circle = continuous Rotate (+ later velocity gestures).
2. Object knobs = Busy / Groove with accumulator feedback (tick marks / haptic-like visual flash when a quantum fires).
3. Layer panel = surgery only.

## 6. Algorithm sketch (implementation order)

1. **Continuous phase Rotate** — implemented 2026-08-22 (`rotation ∈ [0,1)`, live drag, audio horizon invalidate).
2. **Accumulator helper** shared by Busy + Groove.
3. **Euclidean necklace** generator as even pole (`E(k,n)` + rotation).
4. **Gap-vector interpolation** toward cluster pole; unit-step projection onto free slots under pins.
5. A/B: cluster pole = anti-even vs metrical-weak-beat bias vs gap-skew.
6. Direct circular rotate gesture (still open).

Tests required:

- Rotate mid-drag: phase changes monotonically with knob value (no dead zone longer than 1 pointer sample at fine step).
- Busy drag across range: number of density events ≈ expected quanta; pins survive.
- Groove small move: ≤1 unpinned hit moves ≤1 step; hit ids preserved.

## 7. What not to do

- More competitor browsing of circular sequencers (already covered).
- Continuous float Distribution that regenerates the whole pattern.
- Making every control continuous by subdividing the grid finer without changing the event model (still feels like random jumps).
- Hiding structural changes behind smooth animations without audio/state change (fake continuity).

## 8. Success criteria for the next prototype slice

A user dragging Rotate for one second should:

1. see hits move smoothly (or at least every frame of meaningful delta);
2. hear phase shift without waiting for pointer-up;
3. describe it as “turning the beat,” not “a parameter that sometimes snaps.”

A user dragging Busy/Groove should hear a **steady stream of small structural changes**, not silence then a jump.
