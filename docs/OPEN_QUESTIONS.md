# Open Questions

Do not block the first prototype on these unless they become necessary.

## Next up — navigation & selection (pick this soon)

**Next app fix:** layer navigation and selection logic. Current two-level object/ring navigation (see DECISIONS) is decided in principle; the interaction and layout still need a coherent pass.

Open design questions for that pass:

1. **How to select a specific layer** — clear, reliable ways to enter ring level (tabs, ring click, hit click, keyboard?) and exit without ambiguity; especially when several rings are close in the concentric view.
2. **How much the UI may change on selection** — preference for **visual continuity**: ring geometry (especially radius / size) should stay the same across object ↔ ring selection if practical, so the circle does not jump or reflow when focus changes.
3. **Control layout / allowed size** — selection chrome and inspectors need a proper layout budget (fixed or reserved regions) so controls can show/hide without forcing the circle to resize.

Capture decisions from that work in `DECISIONS.md` and update `INTERACTION_MODEL.md` when settled.

## Resolved enough to treat as product law

- **Persistent / repeatable exploration** (same configuration ⇒ same result; invertible macros): decided 2026-08-22. Remaining work is implementation debt, not an open product question. See DECISIONS and ALGORITHM_SPEC §1a.

## Highest priority

1. What exact algorithm makes Distribution feel continuous, musical, and predictable **while remaining invertible or at least Busy-safe**?
2. What is the best preservation score when density decreases (and the matching restore order when density increases)?
3. How should collisions be handled when resolution changes and multiple pinned hits quantize to the same step?
4. How do we show generated vs. overridden state without visual clutter?
5. Is chance pattern fill quantitatively readable enough at small sizes?
6. Can ring rotation be direct without causing drag-target ambiguity?
7. How many rings can remain usable in a desktop web app before hit targets become too small?
8. Should Level C path-independence (any order of setting knobs → same pattern) be required, or is Level B invertibility enough for v1?

## Later product questions

- Should global performance macros exist in the center of the circle?
- Should Distribution be one control or multiple named modes?
- Should probability include recurrence/conditional modes beyond random/seeded?
- Should rings ever influence one another?
- Should users be able to lock an entire ring against global transforms?
- When Audiotool integration arrives, should export capture one realization or a longer multi-cycle realization?
- Can the Audiotool target format preserve probability semantics, or only materialized events?
- How should project/session persistence work?
