# Package Validation

Validation performed in the packaging environment on 2026-08-22:

- TypeScript source (`src/*.ts`) passes strict `tsc --noEmit` checking with DOM/ES2022 libraries.
- Core generator smoke test passed:
  - default ring generation;
  - density increase preserves prior hit IDs;
  - pinned hits survive an over-constrained density reduction;
  - deterministic PRNG returns the same value for the same key.
- Full `npm install` could not be completed in the packaging runtime because external package installation timed out, so Vite/Vitest were not executed there.

On first Cursor/dev-machine checkout, run:

```bash
npm install
npm test
npm run build
```

Treat any dependency/version issues discovered there as P0 setup work; do not redesign product behavior to work around an environment-specific install issue.
