# Svelte Migration Plan

**Status:** Completed (2026-08-25)  
**Created:** 2026-08-25  
**Target:** Svelte **5.56.10** (runes-only), Vite **8.2.2** SPA via `@sveltejs/vite-plugin-svelte@7.3.0`  
**Out of scope for this migration:** SvelteKit routing/SSR, product feature work, Audiotool, melody

This document is the handoff for multi-session agent work. Each session is sized to finish with a green build/tests and a clear stop state.

---

## 1. Why migrate (and what not to change)

### Goals

- Replace the imperative string-template UI in `src/main.ts` (~2k lines) with declarative Svelte 5 components.
- Keep **domain/generator** and **audio** independent of the framework (existing architecture invariant).
- Preserve musical/UI behavior bit-for-bit where practical: same controls, same morph/preserve semantics, same interaction model.

### Non-goals

- Do **not** rewrite `generator.ts`, `prng.ts`, meter math, or audio scheduling algorithms.
- Do **not** introduce a timeline, piano roll, or new product features during migration.
- Do **not** adopt SvelteKit unless a later decision requires SSR/routes. This app is a single-viewport instrument.

### Product / eng invariants that must survive

From `AGENTS.md` / engineering rules:

- Angle = phase in one shared global cycle; BPM global; rings share revolution duration.
- Generation primary; pins survive; morphing over rematerialize; config identity + seed stability.
- Web Audio is the musical clock; `requestAnimationFrame` is visual-only.
- Domain must not import DOM, Web Audio types in generator, or Nexus.

---

## 2. Current baseline (inventory)

| Area | Location | Notes |
|------|----------|--------|
| Mount | `index.html` → `#app` → `src/main.ts` | Thin `mount(App)` only |
| UI | `src/components/*.svelte` | Svelte 5 runes; no imperative orbit UI |
| Styles | `src/app.css` + component `<style>` | Globals for shell/SVG; Knob dial local |
| Domain | `src/lib/generator.ts`, `meter.ts`, `types.ts`, `prng.ts`, `kits.ts` | Plain TS |
| Audio | `src/lib/audio.ts` (`AudioEngine`) | Keep; state provider callback |
| Project | `src/lib/project.svelte.ts` | `$state.raw` + commands |
| Tests | `tests/generator.test.ts`, `tests/prng.test.ts` | Must keep green every session |
| Tooling | Vite 8 + Svelte 5 + Vitest | Dev: `127.0.0.1:5173` |
| Assets | `public/kits/` | Untouched |

### UI surface to port (from `main.ts`)

**Chrome / layout**

- Full-viewport `.device` shell (`nav-object` / `nav-ring`)
- Top globals: brand, cycle (meter/sub/bars), kit, probability mode, seed
- Stage + orbit wrap
- Control dock: layer tabs/mute row + inspector pane

**Orbit**

- SVG rings, subdivision cells, hit pads (gradients, chance pattern, pin, velocity label)
- Playhead arc on outer resolution grid
- Hub: play/stop + progress rim (`--hub-progress`)
- Pointer: select ring, add hit near subdivision, drag hit (pin after threshold), empty-space deselect

**Controls**

- Custom `FieldSelect` (stack + inline menus)
- BPM: click-to-edit + vertical drag scrub
- Vertical-drag knobs (Busy/Groove/Rotate/Vary object; density/groove/rotate/vary/velocity/chance ring/hit)
- Object inspector vs ring inspector vs hit inspector
- Mutate / Undo (ring + all), sound select, snap, meter overrides, Done

**Animation / transport**

- Continuous `requestAnimationFrame` playhead update (must **not** rebuild whole tree each frame)
- Mid-drag hit visual patch without remounting inspector
- Keyboard: Space play/stop (when not typing), Escape exit ring level

### Current performance-sensitive patterns (preserve intent)

`main.ts` already avoids full `innerHTML` on every change:

- `syncSelectionChrome()` — selection/mute classes only
- `syncOrbitAndLabels()` — replace SVG; keep hub; light label updates
- `patchDraggedHitVisual()` — drag path only
- `updatePlayheadVisual()` — playhead `d` + hub CSS var
- `refreshInspector()` — inspector subtree only when needed
- Rotation / global rotate: do not remount inspector mid-gesture

Svelte must match this: **do not put audio phase into deep `$state` ProjectState** driving full `{#each}` redraws at 60fps.

---

## 3. Target architecture

### Stack decision (locked for this plan)

| Choice | Decision | Rationale |
|--------|----------|-----------|
| Framework | **Svelte 5 runes only** (no legacy `on:`, stores-as-default, `$:` ) | Latest stable; matches Cursor Svelte tooling |
| App shell | **Vite SPA + `vite-plugin-svelte`**, not SvelteKit | Single page, no routes; keep `127.0.0.1:5173` for future Audiotool OAuth |
| Versions (pin at session start) | `svelte@^5.56`, `vite@^8`, `@sveltejs/vite-plugin-svelte@^7`, `svelte-check`, updated Vitest as needed | Plugin 7 requires Vite 8; current repo is Vite 7 |
| Fallback | If Vite 8 upgrade is blocked: `vite@^7` + `@sveltejs/vite-plugin-svelte@^6.2` | Still Svelte 5; document in DECISIONS |
| State | `src/lib/project.svelte.ts` class with `$state` / `$derived`, exposed via `createContext` | Svelte 5 best practice; avoid deep-proxifying huge trees if churn is high — prefer **immutable reassignment** of `ProjectState` (like today’s `setState`) with `$state.raw` if proxies fight generator immutability |
| Audio | Keep `AudioEngine` class; hold instance outside deep reactive graph or as non-proxied field | Prevent accidental reactive audio |
| Playhead | Separate `playheadPhase` updated in rAF, or imperative `{@attach}` / element bind | Visual clock ≠ project state |
| CSS | Keep `app.css` / `styles.css` globals for layout tokens; move component-local rules gradually | Avoid big-bang style rewrite |
| Tests | Keep Vitest domain tests; add thin component tests only where they pay off | Domain tests are the migration safety net |

### Proposed directory layout

```text
index.html
vite.config.ts
svelte.config.js
tsconfig.json
tsconfig.app.json          # if needed for svelte-check
src/
  main.ts                  # mount(App); thin
  App.svelte
  app.css                  # renamed/trimmed global styles
  lib/
    types.ts               # moved or re-exported from current types
    generator.ts           # unchanged logic
    audio.ts
    meter.ts
    prng.ts
    kits.ts
    project.svelte.ts      # reactive project controller + commands
    geometry.ts            # annularSectorPath, ringLayout, marker coords, playhead paths
    labels.ts              # density/rotation/groove label helpers
  components/
    DeviceShell.svelte
    TopGlobals.svelte
    TopCycle.svelte
    BpmControl.svelte
    FieldSelect.svelte
    OrbitStage.svelte
    OrbitSvg.svelte
    OrbitHub.svelte
    RingGroup.svelte
    HitPad.svelte
    Playhead.svelte
    LayerPanel.svelte
    InspectorPane.svelte
    ObjectInspector.svelte
    RingInspector.svelte
    HitInspector.svelte
    Knob.svelte
  public/kits/             # unchanged
tests/                     # domain tests keep importing from src/lib
```

Exact filenames may shift slightly; the **boundaries** matter more than names.

### State / command API (suggested)

`project.svelte.ts` owns:

- `state: ProjectState` (raw or carefully mutated)
- selection helpers
- commands mirroring current `main.ts` mutations: `setGlobalField`, `applyKnob`, `applyGlobalKnob`, `selectRing`, `clearSelection`, `toggleMute`, `addHitAt`, `dragHit…`, `togglePlayback`, etc.
- `audio: AudioEngine` constructed with `() => getSnapshot()`
- derived: `selectedRing`, `selectedHit`, `meterFrame`, `ringLevel`

Components call commands; they do not reimplement generator morphs.

### Component responsibility map

| Component | Owns | Does not own |
|-----------|------|--------------|
| `OrbitSvg` | SVG structure, ring/hit composition, pointer → phase/ring hit-testing | Generator math |
| `HitPad` | Pad path, fills, selection class, velocity/chance visuals | Audio |
| `Playhead` / hub progress | Visual phase only | Musical scheduling |
| `Knob` | Pointer scrub UX | Domain semantics of the field |
| `FieldSelect` | Open/close menu, a11y | Project field meaning |
| Inspectors | Bind fields to commands | Full-page layout |

---

## 4. Migration strategy

### Approach: strangler, not big-bang

1. Add Svelte toolchain beside existing app.
2. Mount a Svelte `App` that initially **embeds or reimplements shell**, while domain modules stay shared.
3. Port UI vertical slices until `main.ts` imperative UI is empty.
4. Delete dead string-render helpers; update docs.

**Do not** keep dual UIs long-term. Prefer: after Session 1 shell mounts, new chrome goes only into Svelte.

### Reactivity rules (mandatory for agents)

1. Prefer **immutable `ProjectState` updates** (spread rings/hits) matching current generator style — then assign `state = next`.
2. If using deep `$state` proxies, never pass proxied rings into pure generator functions without `snapshot()` / structuredClone of plain data — generator tests assume plain objects.
3. Playhead / drag visuals: prefer local state, `bind:this`, or `{@attach}` over invalidating all hits.
4. Key `{#each}` by `ring.id` / `hit.id`, never index.
5. Use `onclick={...}` (Svelte 5), not `on:click`.
6. Window listeners: `<svelte:window>` / `<svelte:document>`.
7. Run **svelte-autofixer / `svelte-check`** on every new `.svelte` file before closing a session.

### Risk register

| Risk | Mitigation |
|------|------------|
| Full reactive redraw during playback | Isolate playhead; `$state.raw` or non-reactive phase |
| Generator gets Svelte proxies | Snapshot plain objects at command boundary |
| Focus loss on inspector refresh | Svelte partial updates should help; avoid `{#key}` on whole inspector for rotate |
| Drag feel regression | Port `DRAG_PIN_THRESHOLD`, `patchDraggedHitVisual` behavior; manual checklist |
| Vite 8 peer dep friction | Fallback to plugin 6 + Vite 7 |
| CSS specificity / scoped styles | Keep critical layout in global `app.css` initially; `:global` sparingly for SVG |
| Accidental product changes | Session checklist: no new features; compare UX script |

---

## 5. Session plan (execute in order)

Each session starts by reading:

1. This file (§ status checklist + current session)
2. `docs/DECISIONS.md` (interaction / transport / macros)
3. `AGENTS.md` invariants

Each session ends by updating **§8 Session log** and the checklist in §6.

---

### Session 0 — Decision lock & branch (short)

**Goal:** Confirm approach before code churn.

**Tasks**

- [x] Confirm Vite SPA + Svelte 5 (not Kit) with user if not already agreed.
- [ ] Create branch `chore/svelte-migration` (or similar). — **blocked: no git repo in workspace**
- [x] Add decision entry to `docs/DECISIONS.md` pointing at this plan.
- [x] Note chosen package versions after `npm view` at session time.

**Done when:** Decision recorded; branch ready.

---

### Session 1 — Tooling scaffold (no behavior change yet)

**Goal:** App builds with Svelte; domain tests still pass; old UI may still run **or** thin Svelte shell replaces mount.

**Tasks**

- [x] Add deps: `svelte`, `@sveltejs/vite-plugin-svelte`, `svelte-check`; upgrade Vite to 8 (or document fallback).
- [x] Add `svelte.config.js` (runes / modern defaults).
- [x] Update `vite.config.ts`: svelte plugin; **preserve** `server.host = 127.0.0.1`, `port = 5173`.
- [x] Update `tsconfig` for Svelte (`moduleResolution`, `types`, path aliases if used).
- [x] Add `src/main.ts` mount via `mount(App, { target: #app })`.
- [x] Temporary strategy pick **one**:
  - **A (safer):** Svelte `App.svelte` renders a placeholder + keep old UI behind a flag; or
  - **B (cleaner):** Immediately host empty `DeviceShell` and accept blank UI until Session 2–3.
  - Prefer **B** only if Session 2 follows immediately; otherwise **A**. → **Chose A** (`{@attach}` → `initLegacyUi`)
- [x] Scripts: `check` → `svelte-check --tsconfig …`; ensure `build` / `test` work.
- [x] Move domain files to `src/lib/` **or** keep `src/*.ts` and import from components — pick one and stick to it (recommend `src/lib/` + update test imports). → **Kept `src/*.ts` for Session 1**; lib move in Session 2

**Done when:** `npm test`, `npm run build`, `npm run check` succeed; `npm run dev` serves on `127.0.0.1:5173`.

**Do not:** Port orbit or knobs yet.

---

### Session 2 — Project controller + audio wiring

**Goal:** Reactive project API exists; audio play/stop works from a minimal Svelte control.

**Tasks**

- [x] Implement `project.svelte.ts` (or `ProjectController` class) with initial state matching current defaults (seed `4242`, two rings, macros from rings).
- [x] Wrap mutations as commands; call existing generator helpers only.
- [x] Construct `AudioEngine` with snapshot getter of **plain** `ProjectState`.
- [x] `createContext` provider in `App.svelte`.
- [x] Minimal UI: Play/Stop button + BPM number proving audio + state round-trip.
- [x] Ensure kit load path still works (`public/kits`).

**Done when:** Play/Stop audible; tests green; no dependency from `generator.ts` on Svelte.

**Do not:** Full orbit SVG.

---

### Session 3 — Device shell + top globals + FieldSelect

**Goal:** Layout chrome matches current device panel without orbit interactivity.

**Tasks**

- [x] Port `DeviceShell` structure from `render()` markup.
- [x] Port `TopGlobals`, `TopCycle`, kit/prob/seed fields.
- [x] Port `FieldSelect` behavior (open one menu, outside click, keyboard if present).
- [x] Port BPM control (edit + vertical drag) and cycle selects.
- [x] Apply global CSS so first viewport still reads as the device (not a generic dashboard).
- [x] Wire global meter frame → `applyMeterFrameToRings` as today.

**Done when:** Changing kit/prob/seed/meter/BPM updates state; BPM resyncs transport when playing (existing `resyncTransport` behavior).

**Manual check:** Focus retention while editing seed; disabled seed in random mode.

---

### Session 4 — Orbit SVG render + hub + playhead (read-mostly)

**Goal:** Visual circle matches current geometry; playhead animates; hub toggles playback.

**Tasks**

- [x] Extract pure geometry helpers from `main.ts` into `geometry.ts` (sector paths, layout radii, playhead arc, colors/gradients helpers).
- [x] `OrbitSvg` + `RingGroup` + `HitPad` **render** from state (keyed each).
- [x] `OrbitHub` play icon + progress rim CSS var.
- [x] rAF loop updates playhead **without** rewriting all hit pads.
- [x] Selection chrome classes (`selected`, `muted`) from state.
- [x] Preserve velocity brightness/tint, chance pattern fill, pin outline encodings.

**Done when:** Static pattern displays correctly for default project; playhead tracks `audio.getPhase()` while running.

**Do not:** Finish drag/add yet if time-constrained — stub pointer handlers with TODOs. → **Stubbed in OrbitStage**

---

### Session 5 — Orbit pointer interactions

**Goal:** Parity with `bindSvgInteractions` + window pointer drag.

**Tasks**

- [x] Pointer phase from SVG coordinates (`pointerPhase`, nearest ring).
- [x] Click empty → clear selection; click ring → select; near subdivision → `addManualHit`.
- [x] Drag hit with `DRAG_PIN_THRESHOLD`; pin + `source: manual` after move; `syncGrooveResiduals` on pointerup.
- [x] Mid-drag visual update strategy (component-local or attach) — no full inspector remount. → **state updates per move (keyed HitPads)**
- [x] Escape / Done / re-click tab / empty stage exit ring level (coordinate with Session 6 if inspector missing). → **Escape + empty stage; Done/tabs in Session 7**

**Done when:** Manual UX matches `docs/DECISIONS.md` hit cell / drag / pin rules.

**Manual check:** Add hit, drag pin, densify/sparsify still preserves pin (domain already tested).

---

### Session 6 — Knobs + inspectors

**Goal:** Object / ring / hit inspectors at parity.

**Tasks**

- [x] `Knob.svelte` vertical drag (`KNOB_DRAG_PX`, `ROTATE_KNOB_DRAG_PX`, fine modifier if present).
- [x] Object macros: Busy, Groove (UI polarity `grooveAmount = 1 - distribution`), Rotate, Vary, Mutate all / Undo all.
- [x] Ring inspector: density, groove, rotate, vary, mutate/undo, sound, snap, meter overrides, constraint badge.
- [x] Hit inspector: velocity, chance, remove, pin indicators.
- [x] Nav levels: hide object macros at ring level; show Done.
- [x] Rotate gestures must **not** remount inspector (current product decision).

**Done when:** All inspector fields from current `ringInspector` / `hitInspector` / object bar exist and call the same generator paths.

---

### Session 7 — Layer panel + remaining chrome + keyboard

**Goal:** Layer tabs, mute row, add/remove ring, keyboard shortcuts.

**Tasks**

- [x] Layer tabs select / deselect; mute buttons; add/remove ring with `makeDefaultRing`.
- [x] Space = play/stop when not typing; Escape exits ring level.
- [x] `sanitizeSelection` after ring removal.
- [x] Ensure muted rings dim in SVG and skip audio (engine already skips — verify UI class).

**Done when:** Ring add/remove/mute/selection parity with current app.

---

### Session 8 — Delete imperative UI; CSS cleanup; hardening

**Goal:** No dual UI; dead code gone; build clean.

**Tasks**

- [x] Delete leftover `main.ts` string render/bind helpers (file should only mount). → deleted `legacy-ui.ts`; `main.ts` already mount-only
- [x] Split CSS: globals vs component `<style>`; keep SVG rules working. → `styles.css` → `app.css`; Knob dial styles in `Knob.svelte`
- [x] Run `svelte-check`; fix a11y warnings that are quick wins (labels on knobs/menus). → 0 errors/warnings; layer tab / add-ring labels
- [x] Confirm `npm run build` output still static `dist/` suitable for simple hosting.
- [x] Smoke: `docs/UX_TEST_SCRIPT.md` exploratory paths (generation-first, preservation, continuous play). → code-path audit (no browser); live UX still manual

**Done when:** Repo has no imperative orbit UI; checklist §6 complete for code.

---

### Session 9 — Docs & product architecture decision

**Goal:** Documentation matches reality.

**Tasks**

- [x] Update `docs/ARCHITECTURE.md` (scaffold is Svelte 5 + Vite SPA).
- [x] Update `README.md` run instructions / stack description.
- [x] Update `docs/PROTOTYPE_PLAN.md` Phase 4 (framework chosen: Svelte).
- [x] Update `docs/DECISIONS.md` with migration completed + any reactivity decisions (`$state.raw`, playhead isolation).
- [x] Optional: short note in `AGENTS.md` that UI is Svelte components under `src/components`.
- [x] Mark this plan **Status: Completed** and fill session log.

**Done when:** New agents reading docs would not try to edit string-template `main.ts` UI.

---

## 6. Global definition of done

Migration is complete when:

- [x] Latest Svelte 5 runes app mounts from `index.html`.
- [x] All pre-migration user-visible behaviors from README “What the scaffold already demonstrates” still work. — **code parity; live UX smoke remains available via `docs/UX_TEST_SCRIPT.md`**
- [x] Domain Vitest suite green; no generator logic inside `.svelte` files beyond calling APIs.
- [x] Playhead animation does not rebuild the full hit list every frame.
- [x] Pinned hits / Busy / Groove invertibility unchanged (tests + spot check). — **domain tests green**
- [x] Dev server remains `127.0.0.1:5173`.
- [x] Docs updated; this plan marked completed.
- [x] No SvelteKit dependency unless explicitly added later.

---

## 7. Agent operating notes (every session)

```text
Priority: interaction parity > clean components > CSS elegance
Do not: add features, redesign layout, change generator semantics
Verify: npm test && npm run check && npm run build
Svelte: runes only; use svelte-autofixer / svelte-check on new components
Browser: do not use browser automation unless visual bug is blocking and code review failed
Handoff: append §8 Session log with files touched, leftover TODOs, and next session id
```

### Suggested prompt stub for the next agent

> Continue Svelte migration per `docs/SVELTE_MIGRATION_PLAN.md`. Execute **Session N** only. Do not start Session N+1. Follow §7 agent notes. Update the session log when done.

---

## 8. Session log

| Session | Date | Agent / chat | Result | Next |
|---------|------|--------------|--------|------|
| 0 | 2026-08-25 | start | Decision already in DECISIONS.md. **No `.git` repo** — branch `chore/svelte-migration` skipped. Pinned: `svelte@5.56.10`, `vite@8.2.2`, `@sveltejs/vite-plugin-svelte@7.3.0`, `svelte-check@4.7.6`. | Session 1 |
| 1 | 2026-08-25 | start | Tooling live. Strategy **A**: `App.svelte` mounts via `{@attach}` → `initLegacyUi` in `legacy-ui.ts` (former `main.ts`). Domain files still under `src/` (lib move deferred). `npm test` / `check` / `build` green. | Session 2 |
| 2 | 2026-08-25 | continue | Domain → `src/lib/` + `$lib` alias. `ProjectController` (`$state.raw` + plain `getSnapshot`) + context. App shows `TransportProbe` (Play/Stop + BPM); `legacy-ui.ts` retained for porting. Full circle UI temporarily offline. | Session 3 |
| 3 | 2026-08-25 | continue | Device shell + TopGlobals/TopCycle/FieldSelect/BpmControl. Project cmds: kit/prob/seed/meterFrame. Stage has hub Play/Stop stub; control-dock empty. `npm test`/`check`/`build` green. | Session 4 |
| 4 | 2026-08-25 | continue | `$lib/geometry` + OrbitStage/Svg/RingGroup/HitPad/Playhead/Hub. rAF mutates playhead `d` + hub `--hub-progress` only (no project phase state). Pointer TODO Session 5. | Session 5 |
| 5 | 2026-08-25 | continue | Pointer select/add/drag/alt-remove; `$lib/pointer`; Escape clear; Space play. Mid-drag via state (not visual patch). | Session 6 |
| 6 | 2026-08-25 | continue | `$lib/labels` + ProjectController inspector cmds. `Knob` / `ObjectInspector` / `RingInspector` / `HitInspector` / `InspectorPane` in control-dock. Groove polarity + no inspector remount on rotate. Layer tabs still Session 7. | Session 7 |
| 7 | 2026-08-25 | continue | `LayerPanel` (tabs toggle-select, mute, +Ring via Busy-aligned `makeDefaultRing`). `sanitizeSelection` on remove. Space/Esc already; Delete/Backspace removes selected hit. Mute dim via `.ring-group.muted`. | Session 8 |
| 8 | 2026-08-25 | continue | Deleted `legacy-ui.ts`. `styles.css`→`app.css`; Knob styles co-located. Static `dist/` (html+css+js). `npm test`/`check`/`build` green. UX script: code paths mapped (hub play, Busy/Density, Rotate, hit vel/chance/drag, pin+density, meter, Mutate, +Ring, seeded Prob, stop); live UX smoke left to user. | Session 9 |
| 9 | 2026-08-25 | continue | Docs: ARCHITECTURE, README, PROTOTYPE_PLAN Phase 4, DECISIONS (migration complete + `$state.raw`/playhead), AGENTS UI stack note. Plan **Status: Completed**. | — |

*(Append rows as sessions complete.)*

---

## 9. Reference map (where behavior lives)

| Behavior | Location |
|----------|----------|
| Mount | `src/main.ts` → `App.svelte` |
| Device chrome | `DeviceShell`, `TopGlobals`, `TopCycle`, `BpmControl`, `FieldSelect` |
| Orbit SVG / playhead / hub | `OrbitStage`, `OrbitSvg`, `RingGroup`, `HitPad`, `Playhead`, `OrbitHub` |
| Pointer select/add/drag | `OrbitStage` + `$lib/pointer` |
| Knobs / inspectors | `Knob`, `ObjectInspector`, `RingInspector`, `HitInspector`, `InspectorPane` |
| Layer tabs / mute / add | `LayerPanel` |
| Project commands | `$lib/project.svelte.ts` |
| Geometry / labels | `$lib/geometry`, `$lib/labels` |
| Domain | `$lib/generator`, `$lib/audio`, `$lib/meter`, `$lib/prng`, `$lib/kits` |

Domain entry points remain in `generator.ts` (`reconcileDensity`, `morphDistribution`, `mutateRing`, `addManualHit`, …) and `audio.ts`.

---

## 10. Explicit non-regressions checklist (final QA)

Copy into the Session 8/9 PR description:

- [ ] Default two rings load with useful patterns
- [ ] Play/Stop from hub; Space when not typing
- [ ] BPM drag + type; playing resync keeps phase
- [ ] Object Busy/Groove/Rotate/Vary + Mutate all / Undo all
- [ ] Select ring → ring inspector; Done/Esc returns to object
- [ ] Mute dims + silences ring
- [ ] Add/remove ring
- [ ] Click subdivision adds hit; drag pins after threshold
- [ ] Velocity / chance visuals; hit inspector edits
- [ ] Seeded vs random probability mode; seed disabled when random
- [ ] Kit switch changes timbre
- [ ] Continuous play while editing knobs/hits
- [ ] `npm test` / `npm run check` / `npm run build`
