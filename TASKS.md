# Prioritized Development Tasks

## P0 — make the scaffold trustworthy

- [x] Run `npm install`, `npm test`, and `npm run build` in the development environment.
- [ ] Fix any browser/runtime bugs across current Chrome + Firefox.
- [x] Verify Web Audio resumes correctly after user interaction.
- [x] Verify no duplicate events are scheduled after BPM/cycle edits.
- [x] Ensure direct hit drag does not accidentally add a second hit.
- [x] Ensure ring/hit selection remains stable during playback.
- [x] Add keyboard-accessible alternatives for drag/add/remove actions if needed for testing.

## P1 — preservation semantics

- [ ] Add comprehensive unit tests for pinned hit preservation.
- [ ] Define over-constrained density behavior in UI.
- [ ] Improve collision handling on resolution changes.
- [ ] Preserve hit identity across Distribution changes.
- [ ] Consider per-property override tracking only if whole-hit pinning proves too coarse.

## P1 — musical generator quality

- [ ] Implement and compare at least 3 Distribution algorithms.
- [ ] Measure how many hits move for small Distribution changes.
- [ ] Improve “best next hit” scoring for density increases.
- [ ] Improve “least destructive removal” scoring for density decreases.
- [ ] Make Variation amount map predictably to number and distance of moved events.
- [ ] Create a small set of useful default ring profiles.

## P1 — interaction quality

- [ ] Prototype direct ring rotation by drag without conflicting with hit drag.
- [ ] Prototype a direct velocity gesture; compare with inspector-only editing.
- [ ] Evaluate patterned chance fills at small marker sizes.
- [ ] Add clear actual-trigger feedback during probabilistic playback.
- [ ] Test ring add/remove at 1, 2, 4, 6, 8 rings.

## P2 — whole-object feeling

- [x] Prototype global macros as the primary control strip: Busy, Groove, Rotate, Vary + Mutate all.
- [x] Ensure macro transforms preserve per-ring identity and pinned hits.
- [ ] User-test whether the macros strengthen the “one instrument” / discovery-first feeling.
- [x] Consider collapsing layer detail until a ring is explicitly focused for surgery.

## P3 — persistence/capture

- [ ] Define serialization format for generator state.
- [ ] Define `CapturedRealization` data model independent from Audiotool.
- [ ] Add capture of one cycle and N cycles.
- [ ] Verify seeded capture is reproducible.

## P4 — Audiotool spike, only after UX validation

- [ ] Read current Nexus docs again; version may have changed.
- [ ] Add isolated `ProjectExporter` adapter.
- [ ] Authenticate with `project:write`.
- [ ] Identify appropriate percussion pattern/note entity representation.
- [ ] Write a captured fixed realization into a test project.
- [ ] Verify resulting events are editable.
- [ ] Do not route live timing through Nexus.
