# Orbit Rhythm

Working title for a circular rhythm instrument prototype.

**Live demo:** https://que-passa.github.io/orbit-rhythm/

**Repository:** https://github.com/que-passa/orbit-rhythm

This repository is a product/design/engineering handoff for an agentic development project in Cursor. It contains:

- a consolidated product specification from the discovery interview;
- UX and interaction principles;
- algorithm notes for stable generative rhythms, pinned overrides, re-quantization, and deterministic probability;
- a verified research/reference pack;
- an MVP/prototype plan and acceptance criteria;
- Cursor/agent rules to keep implementation aligned with the product intent;
- a runnable **Svelte 5 + Vite SPA** prototype with live playback, ring-level generation controls, per-hit velocity/chance, seeded probability, add/remove rings, direct radial hit editing, and selectable drum kits (built-in synth plus cleared sample packs).

The code is intentionally a **prototype foundation**, not a final sequencing engine. The product's hardest problems are interaction quality and musical behavior, not rendering a circle.

## Product in one sentence

> A continuously playable circular rhythm instrument where musicians shape rhythmic rules instead of programming steps, while retaining direct control over every generated hit.

## Core interaction principle

> **Global generative rules create the rhythm; local direct manipulation overrides the rules without destroying them.**

The user should be able to say, in effect: “16 subdivisions, 5 hits, distributed like this, rotated here, with this amount of variation,” hear the result immediately, then grab any generated event and override it. Later generator changes should preserve those edits where possible.

## Start here

Read these in order:

1. [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md)
2. [`docs/INTERACTION_MODEL.md`](docs/INTERACTION_MODEL.md)
3. [`docs/ALGORITHM_SPEC.md`](docs/ALGORITHM_SPEC.md)
4. [`docs/PROTOTYPE_PLAN.md`](docs/PROTOTYPE_PLAN.md)
5. [`docs/RESEARCH_REFERENCES.md`](docs/RESEARCH_REFERENCES.md)
6. [`AGENTS.md`](AGENTS.md)

## Run locally

Requirements: Node.js 20+.

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). The host is fixed so the same origin can later be used for Audiotool Nexus OAuth without changing the local setup.

Useful scripts:

```bash
npm test          # domain Vitest suite
npm run check     # svelte-check
npm run build     # static dist/ (html + assets)
npm run build:pages   # production build for GitHub Pages (/orbit-rhythm/ base)
```

Stack: Svelte 5 (runes), Vite 8, TypeScript. UI in `src/components/`; domain/audio in `src/lib/`. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## What the scaffold already demonstrates

- global BPM and cycle length;
- all rings share one revolution duration;
- per-ring resolution, density, distribution, rotation, swing, and variation;
- two useful default rings (kick + snare);
- add/remove rings with useful default sounds and generated patterns;
- continuous playback while editing;
- quantized radial hit placement with an optional free-timing toggle;
- direct hit dragging around the ring;
- per-hit velocity (brightness / tint) and chance (pattern fill);
- manual changes pin a hit so later generation attempts to preserve it;
- random and deterministic seeded probability modes;
- one-cycle MIDI export (GM drums);
- **Orbit Synth** — built-in Web Audio percussion (default kit, no asset dependency);
- optional sample kits with verified licenses (see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)).

## Explicitly out of scope for the first prototype

- Audiotool project writing/export;
- melody/pitch sequencing;
- independent ring cycle lengths;
- cross-ring conditional logic;
- production-quality sound design;
- a full DAW/editor workflow;
- arbitrary circle deformation;
- a piano roll, timeline, step grid, or conventional step sequencer as the primary UI.

## Success criterion

The first milestone is successful only if a user can create an interesting groove primarily by shaping ring-level rules, then make a few local corrections, while feeling that they are manipulating **one evolving musical object** rather than several conventional sequencers wrapped into circles.

## License

- **Source code:** [MIT](LICENSE)
- **Sample kits:** see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) — third-party audio, not covered by MIT

## GitHub Pages

Pushes to `main` deploy automatically via GitHub Actions. Enable **Settings → Pages → Source: GitHub Actions** on the repository before the first deploy.
