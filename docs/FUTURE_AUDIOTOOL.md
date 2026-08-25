# Future Audiotool Integration Notes

**Status:** deliberately deferred from the rhythm prototype.

Verified against Audiotool developer documentation on 2026-08-22.

## Current SDK

Audiotool documents `@audiotool/nexus` v0.0.17 as a JS/TS package for interacting with multiplayer Audiotool projects in real time.

Docs:

- https://developer.audiotool.com/
- https://developer.audiotool.com/js-package-documentation/
- https://developer.audiotool.com/js-package-documentation/documents/Overview.html
- https://developer.audiotool.com/js-package-documentation/documents/Getting_Started.html
- https://developer.audiotool.com/js-package-documentation/documents/All_Entities.html

## Local development detail

Audiotool’s current getting-started documentation requires OAuth redirects using:

`http://127.0.0.1:5173/`

rather than `localhost`, with `project:write` scope for project modification.

The included Vite config already uses this host/port so later integration does not require changing the local development origin.

## Architectural constraint

Audiotool explicitly notes that Nexus “real time” document synchronization is not currently synchronized to the DAW playhead, and gives an example API latency of roughly 150–300 ms in central Europe to US-Central servers.

Therefore:

- **do not use Nexus as the live percussion clock**;
- keep live playback local in Web Audio;
- generate/capture symbolic events locally;
- use Nexus to write/modify Audiotool project entities after the user chooses a realization or requests export/commit.

## Integration spike goals

When the rhythm instrument is validated:

1. authenticate via Nexus;
2. open a target project;
3. identify the most appropriate Audiotool entity/device/pattern representation for percussion hits;
4. write one fixed captured realization;
5. verify that resulting events remain editable in Audiotool;
6. test multi-cycle export for probabilistic material;
7. confirm whether velocity and per-hit timing map cleanly;
8. keep generator state in this app unless Audiotool exposes a suitable native representation.

## SDK stability

Audiotool states that Nexus is under heavy development and backend changes may break integrations. Isolate the Audiotool adapter behind a small interface so core rhythm/generator code has no Nexus dependency.

Suggested future boundary:

```ts
interface ProjectExporter {
  exportRealization(realization: CapturedCycle | CapturedCycles): Promise<void>
}
```

Do not let Audiotool entity types leak into generator/domain logic.
