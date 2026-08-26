# Focused Research Backlog

The broad competitor scan is complete enough for the prototype. Future research should answer implementation/design questions.

**Evaluation gate (2026-08-22, D8 2026-08-26):** First-level macros Busy / Groove / Rotate / Swing / Vary satisfy persistence round-trips. Groove cluster pole is role-metrical (Slice 1). Generated velocity is metrical (Slice 2). Density park uses metric/role keep-score with LIFO restore (Slice 3). Swing is a non-destructive 8th-note warp (Slice 4 / D5). MIDI cycle capture is adapter-only (Slice 5 / D6). Level C path-independence is **not required** for v1 (D8).

## 1. Incremental rhythm generation under hard constraints

Find algorithms or analogous systems where:

- a generative solution exists;
- users pin/manual-edit some elements;
- parameter changes re-solve around pinned elements;
- solution changes are minimum-distance rather than fully regenerated.

Look beyond music:

- parametric CAD;
- procedural layout tools;
- constraint solvers;
- generative graphics;
- procedural animation;
- level-design tools.

Output needed: 3–5 algorithmic patterns applicable to ring hits.

## 2. Rhythm similarity / preservation metrics

Research which distance functions best preserve perceived rhythm when:

- resolution changes;
- one hit is inserted/removed;
- patterns rotate;
- grids differ.

Starting concepts:

- circular swap distance / necklace representations;
- edit distance for rhythm;
- inter-onset interval/gap-vector distance;
- phase-distance matching;
- metrical-weighted distance.

Output needed: candidate cost function for re-quantization and density changes.

## 3. Continuous Distribution / performable Groove

Need a one-dimensional control that is:

- predictable;
- musically broad;
- continuous enough for live manipulation;
- preservation-friendly.

Compare:

- maximally even ↔ clustered gap-vector interpolation with **unit-step morphs** (move ≤1 hit per quantum);
- metrical-weighted placement;
- syncopation-targeted transforms;
- low-discrepancy sequences;
- controlled stochastic point processes on a circle.

Related: continuous **phase Rotate** (float offset) vs discrete step rotate — see `CONTROL_SYSTEM_RESEARCH.md`.

Output needed: A/B-testable algorithms, not prose only.

## 4. Radial HCI

Research:

- Fitts-law issues for dense circular targets;
- drag selection on concentric rings;
- radial menus vs direct manipulation;
- rotate gesture conflicts;
- target magnification/focus techniques;
- touch/pen adaptation if mobile becomes relevant.

Output needed: interaction recommendations with specific conflict-resolution strategies.

## 5. Probability visualization

Research visual encodings suitable for small circular marks:

- hatching density;
- dot density;
- segmented/partial fill;
- stroke texture;
- opacity (likely weaker because selection/playback also need luminance);
- animated realization history.

Output needed: 3 visual variants tested at realistic ring densities.

## 6. Whole-object performance transformations

Research transformations that affect all rings while respecting their identity:

- proportional density scaling;
- phase compression/expansion is disallowed if it deforms the circle, but musical transforms may still exist;
- coordinated variation;
- selective thinning;
- accent/intensity macros.

Output needed: 2–3 macros that feel instrument-like rather than “randomize all.”
