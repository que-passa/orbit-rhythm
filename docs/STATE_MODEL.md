# Suggested State Model

This is a suggested domain boundary, not a requirement to keep these exact TypeScript names.

```ts
type ProbabilityMode = "random" | "seeded"
type SoundKind = "kick" | "snare" | "hat" | "clap" | "tom" | "rim"
type Subdivision = 2 | 4 | 8  // steps per beat: 8th / 16th / 32nd

interface Hit {
  id: string
  phase: number       // normalized [0,1)
  velocity: number    // [0,1]
  chance: number      // [0,1]
  enabled: boolean
  pinned: boolean
  source: "generated" | "manual"
}

interface Ring {
  id: string
  name: string
  sound: SoundKind
  /** Derived: effectiveBeats × effectiveSub × global.bars */
  resolution: number
  /** null = inherit global beatsPerBar */
  beatsPerBar: number | null
  /** null = inherit global subdivision */
  subdivision: Subdivision | null
  density: number
  busyAnchor: number   // density at Busy = 1
  distribution: number // [0,1], semantics subject to research
  rotation: number     // continuous phase offset in [0,1)
  variation: number    // [0,1]
  mutationNonce: number
  snap: boolean
  hits: Hit[]
  latentHits: Hit[]
  hitSeq: number
}

interface ProjectState {
  bpm: number
  beatsPerBar: number
  subdivision: Subdivision
  bars: number
  probabilityMode: ProbabilityMode
  seed: number
  rings: Ring[]
}
```

Cycle duration uses `beatsPerBar × bars` quarter-notes at BPM. Ring step count is always derived from inheritance; do not store an independent absolute resolution as authoring state.
## Important architectural separation

Do not conflate:

- generator state;
- playback realization;
- future exported events.

Suggested conceptual layers:

```ts
GeneratorState -> ScheduledRealization -> CapturedRealization -> ProjectExporter
```

The generator should remain editable even after one realization has been captured/exported.
