# Open Questions

Do not block the first prototype on these unless they become necessary.

## Next up

Navigation & selection is locked (2026-08-26). See DECISIONS “Navigation & selection” and D7. Direct circular rotate (Slice 7) is the next interaction pass.

## Resolved enough to treat as product law

- **Persistent / repeatable exploration** (same configuration ⇒ same result; invertible macros): decided 2026-08-22. Remaining work is implementation debt, not an open product question. See DECISIONS and ALGORITHM_SPEC §1a.

## Highest priority

1. What exact algorithm makes Distribution feel continuous, musical, and predictable **while remaining invertible or at least Busy-safe**?
2. ~~What is the best preservation score when density decreases (and the matching restore order when density increases)?~~ **v1 lock (Slice 3, 2026-08-26):** park by crowding + metric weight + role fit; restore LIFO. Hear Batch B before revisiting.
3. How should collisions be handled when resolution changes and multiple pinned hits quantize to the same step?
4. How do we show generated vs. overridden state without visual clutter?
5. Is chance pattern fill quantitatively readable enough at small sizes?
6. Can ring rotation be direct without causing drag-target ambiguity?
7. How many rings can remain usable in a desktop web app before hit targets become too small?
8. ~~Should Level C path-independence (any order of setting knobs → same pattern) be required, or is Level B invertibility enough for v1?~~ **Decided 2026-08-26 (D8):** Level B is enough for the usefulness pass; Level C is not required. See DECISIONS.

## Later product questions

- Should global performance macros exist in the center of the circle?
- Should Distribution be one control or multiple named modes?
- Should probability include recurrence/conditional modes beyond random/seeded?
- Should rings ever influence one another?
- Should users be able to lock an entire ring against global transforms?
- When Audiotool integration arrives, should export capture one realization or a longer multi-cycle realization?
- Can the Audiotool target format preserve probability semantics, or only materialized events?
- How should project/session persistence work?
