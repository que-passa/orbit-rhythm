# Test Plan

## Unit tests

### Generator invariants

- density increase preserves all existing hits and adds only required hits;
- density decrease never removes pinned hits;
- pinned hits may force actual count above requested density rather than being deleted;
- rotation is non-destructive;
- snapped phases always land on valid resolution points;
- resolution remap preserves pinned timing as closely as possible;
- variation never moves pinned hits;
- generated hit IDs remain stable when the event itself is preserved;
- **configuration identity:** same state + seed ⇒ same phases, velocities, chances, and stable hit keys;
- **Busy invertibility:** Busy min→max (and intermediate restore) preserves identity-bearing pattern when other knobs unchanged;
- Busy does not discard Mutate/Groove results on the unpinned set;
- newly created hit attributes are a pure function of `(seed, ringId, step)` with one shared seed schedule.

### Probability

- seeded outcome is repeatable for identical `(seed, ringId, hitId, cycleIndex)`;
- changing cycle index can change outcome;
- changing unrelated evaluation order does not change a hit’s seeded outcome;
- chance 0 never fires;
- chance 1 always fires.

### Circular math

- phase wraps correctly around 0/1;
- circular distance is symmetric;
- nearest-step mapping is correct at boundaries;
- rotation wraps without drift.

## Integration tests

- playback can start/stop repeatedly;
- changing BPM does not create duplicate scheduling;
- adding/removing rings while playing does not throw;
- direct hit drag updates audio before the next unscheduled occurrence;
- seed/mode changes are reflected in future probability decisions;
- selected hit survives render/state updates.

## Exploratory UX tests

These matter more than automated tests for product success.

### Test 1: generation-first behavior

Ask a new user to make the pattern more interesting. Observe whether they naturally reach for ring-level controls before manually entering many hits.

Failure signal: the user treats the circle as a radial step grid.

### Test 2: preservation mental model

Have user move one hit manually, then change density and resolution.

Ask what they expected before each action.

Failure signal: user expects their manual edit to disappear, or is surprised that another event moves.

### Test 3: Distribution comprehension

Let user hear multiple values without explaining the control.

Ask them to describe what it does.

Failure signal: they describe it as randomize or cannot predict the direction of change.

### Test 4: one-object feeling

After 5–10 minutes, ask: “Does this feel like several drum sequencers, or one instrument/object?”

This subjective answer is a core product metric.
