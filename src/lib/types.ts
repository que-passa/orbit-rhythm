import type { Subdivision } from "./meter"

export type ProbabilityMode = "random" | "seeded"
export type SoundKind = "kick" | "snare" | "hat" | "clap" | "tom" | "rim"
export type { Subdivision }

export interface Hit {
  id: string
  phase: number
  velocity: number
  chance: number
  enabled: boolean
  pinned: boolean
  source: "generated" | "manual"
  /**
   * Phase offset from the role-cluster↔away continuum at the current Groove value.
   * Groove sets phase = continuum(distribution) + grooveResidual so A→B→A restores.
   */
  grooveResidual: number
}

export interface Ring {
  id: string
  name: string
  sound: SoundKind
  /**
   * Derived step count for this ring under the current global meter frame
   * (and any local meter/subdivision overrides). Do not set ad hoc — sync via meter helpers.
   */
  resolution: number
  /**
   * Local meter override (numerator). `null` = follow global `beatsPerBar`.
   * Changing global meter does not rewrite this when set.
   */
  beatsPerBar: number | null
  /**
   * Local subdivision override. `null` = follow global `subdivision`.
   * Changing global subdivision does not rewrite this when set.
   */
  subdivision: Subdivision | null
  /**
   * Local triplet override. `null` = follow global `triplet`.
   * Changing global triplet does not rewrite this when set.
   */
  triplet: boolean | null
  density: number
  /**
   * Density at Busy = 1. Busy maps absolutely: density = max(1, round(busyAnchor * intensity)).
   * Makes Busy reversible without path hysteresis.
   */
  busyAnchor: number
  distribution: number
  /** Continuous cycle-phase offset in [0,1). Applied after swing: displayedPhase = wrap(swungPhase + rotation). */
  rotation: number
  /**
   * 8th-note swing in [-1, 1]. 0 = straight. Positive delays offbeat 8ths.
   * View/playback only — does not rewrite hit.phase (D5).
   */
  swing: number
  variation: number
  mutationNonce: number
  snap: boolean
  muted: boolean
  /** Active audible/editable hits. */
  hits: Hit[]
  /**
   * Hits parked by density/Busy reduction (LIFO). Restored before creating new hits
   * so sparsify→densify keeps identities, velocities, and Mutate/Groove phases.
   */
  latentHits: Hit[]
  /** Monotonic counter for stable hit ids within this ring. */
  hitSeq: number
  /** Pre-Mutate anchor for reset; captured on first Mutate until Reset clears it. */
  mutateSnapshot: MutateSnapshot | null
}

/** Compact pattern state captured before Mutate. */
export interface MutateSnapshot {
  hits: Hit[]
  latentHits: Hit[]
  mutationNonce: number
  hitSeq: number
}

/** Whole-object exploration macros — primary authoring surface. */
export interface GlobalMacros {
  /** Mean fill target in [0,1]; drag scales ring densities while preserving relative roles. */
  intensity: number
  /** Shared evenness setting applied to every ring (cluster pole is role-specific; away pole is Euclidean or displaced). */
  distribution: number
  /** Shared variation amount for Mutate. */
  variation: number
  /** Cycle-phase offset in [0,1); changes rotate all rings by the same delta. */
  rotation: number
  /** Object Swing knob in [-1, 1]; drags apply the same delta to every ring (D5). */
  swing: number
}

export interface ProjectState {
  bpm: number
  /** Global time-signature numerator (denominator fixed /4). */
  beatsPerBar: number
  /** Global straight steps per beat (1=4th, 2=8th, 4=16th, 8=32nd). */
  subdivision: Subdivision
  /** Global triplet spacing for the current subdivision. */
  triplet: boolean
  /** Global bars per revolution. Shared by all rings. */
  bars: number
  probabilityMode: ProbabilityMode
  seed: number
  /** Global drum kit id (see `kits.ts`). Applies to every ring SoundKind role. */
  kitId: string
  rings: Ring[]
  macros: GlobalMacros
  selectedRingId: string | null
  selectedHitId: string | null
}

/** Realized audible fire, dispatched by the audio engine for pad flash. */
export interface OrbitHitFiredDetail {
  ringId: string
  hitId: string
  when: number
}
