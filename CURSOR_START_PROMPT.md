# Suggested First Prompt for Cursor

Use this when opening the repository in Cursor for the first implementation pass:

> Read `README.md`, `AGENTS.md`, `.cursor/rules/*`, `docs/PRODUCT_SPEC.md`, `docs/INTERACTION_MODEL.md`, `docs/ALGORITHM_SPEC.md`, and `docs/DECISIONS.md` before changing code. Then inspect the current prototype. Do not redesign the product or add features outside the documented MVP. First make the prototype robust and pleasant enough for interaction testing: verify playback, direct hit dragging, ring density/distribution/rotation/resolution/variation, pinned override preservation, velocity/chance editing, seeded probability, and add/remove ring behavior. Fix bugs and add tests before adding polish. Preserve the core rule that generator changes morph the current structure rather than clearing and regenerating it. For any algorithmic choice that changes the semantics of Distribution or preservation, explain the choice and update `docs/DECISIONS.md` or `docs/ALGORITHM_SPEC.md`.

## Good follow-up prompt after stability

> Now focus only on the musical quality of `Distribution`, density reconciliation, resolution remapping, and bounded `Variation`. Implement 2–3 alternative algorithms behind a development-only selector so they can be A/B tested with the same UI. Do not add more product features. Add objective invariants/tests plus a short manual listening protocol in `docs/`.

## Good prompt before first user test

> Prepare this prototype for a 15-minute observed UX test using `docs/UX_TEST_SCRIPT.md`. Remove obvious bugs and confusing labels, but do not over-polish. Add lightweight debug visibility for generated vs pinned hits and current exact parameter values. Ensure every test task can be completed without a hidden keyboard-only action.

## Prompt to avoid

Avoid broad prompts such as “make this a professional DAW plugin” or “add all useful rhythm features.” They encourage exactly the product drift this repository is designed to prevent.
