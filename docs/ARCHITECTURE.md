# Architecture Guidance

## Current scaffold

The runnable prototype is a **Svelte 5 (runes) + Vite SPA**:

- Vite 8 + `@sveltejs/vite-plugin-svelte` (not SvelteKit — no routes/SSR);
- TypeScript domain/audio under `src/lib/`;
- UI under `src/components/` (declarative Svelte);
- project state/commands in `src/lib/project.svelte.ts` (`$state.raw` + immutable reassignment);
- Web Audio API (`AudioEngine`);
- Vitest for domain tests.

Dev server stays on `127.0.0.1:5173` for future Audiotool OAuth. Migration history: [`SVELTE_MIGRATION_PLAN.md`](SVELTE_MIGRATION_PLAN.md) (completed) and the 2026-08-25 / completion notes in `DECISIONS.md`.

Do **not** reintroduce imperative string-template orbit UI in `main.ts`. That file only mounts `App.svelte`.

## Desired boundaries

### Domain/generator

Pure functions where possible (`src/lib/generator.ts`, `meter.ts`, `prng.ts`, `types.ts`, `kits.ts`).

Responsibilities:

- circular math;
- hit/ring state;
- density reconciliation;
- distribution transforms;
- variation;
- resolution remapping;
- deterministic random values.

Must not depend on:

- DOM;
- Web Audio;
- Audiotool Nexus;
- Svelte.

### Playback engine

Responsibilities (`src/lib/audio.ts`):

- convert current state to scheduled events;
- use Web Audio time;
- resolve probability at playback time;
- synthesize or trigger prototype percussion;
- report realized trigger events to visualization.

Must not own generator truth. Constructed with a plain `ProjectState` snapshot getter (never Svelte proxies).

### UI/interaction

Responsibilities (`src/components/*`, driven by `ProjectController`):

- render rings/hits/playhead (`geometry.ts` assigns radii and tab order by kit-role: kick inner … hat outer — `rings[]` stays add-order for seeds; the left rail shows All, then inner…outer upward);
- translate pointer interactions to domain commands (picking uses laid-out radii; select does not change geometry);
- expose ring/hit/global controls;
- visualize velocity/chance/pinned state;
- cross-highlight selected/hovered state.

Playhead phase is updated from `requestAnimationFrame` by mutating playhead SVG/`--hub-progress` only — not by writing phase into reactive project state every frame.

### Capture/export

`src/lib/capture.ts` materializes one realized cycle (`CapturedCycle`). `src/lib/midi-export.ts` encodes a GM drum SMF via `@tonejs/midi` (adapter only — not imported by the generator). Settings **Export MIDI** downloads the file. Later Audiotool export can reuse `CapturedCycle`.

```ts
interface CapturedHit {
  phase: number
  velocity: number
  ringId: string
  sound: SoundKind
  midiNote: number
}

interface CapturedCycle {
  beatsPerBar: number
  bars: number
  bpm: number
  hits: CapturedHit[]
}
```

### Audiotool adapter

Future only.

Keep all Nexus auth/project/entity logic in a dedicated module. The generator should be usable with no Audiotool account and no network.

## Timing architecture

Never use DOM animation or `setInterval` as the musical timing source.

Use:

- Web Audio `currentTime` as clock;
- short scheduler lookahead;
- `requestAnimationFrame` for visual phase;
- state snapshots/current state for events that have not yet entered the scheduling horizon.

For production, consider an AudioWorklet only if testing demonstrates the main-thread scheduler is insufficient.

## Rendering architecture

SVG is a strong fit while event counts are moderate because:

- radial geometry is straightforward;
- individual hit targets remain interactive/accessibility-addressable;
- pattern fills for probability are native;
- debugging is easy.

Move to Canvas/WebGL only if actual measured performance/complexity demands it.

Globals for device chrome and SVG classes live in `src/app.css`; component-local rules (e.g. Knob dial) live in the matching `.svelte` `<style>`.
