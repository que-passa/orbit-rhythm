import { displayedPhase } from "./generator"
import { cycleBeats, cycleDurationSeconds } from "./meter"
import { deterministic01 } from "./prng"
import type { ProbabilityMode, ProjectState, SoundKind } from "./types"

/** GM percussion (channel 10). Kick 36, snare 38, closed hat 42, clap 39, low tom 45, rim 37. */
export const GM_DRUM_NOTES: Record<SoundKind, number> = {
  kick: 36,
  snare: 38,
  hat: 42,
  clap: 39,
  tom: 45,
  rim: 37,
}

export interface CapturedHit {
  phase: number
  velocity: number
  ringId: string
  sound: SoundKind
  midiNote: number
}

export interface CapturedCycle {
  beatsPerBar: number
  bars: number
  bpm: number
  hits: CapturedHit[]
}

function shouldCapture(
  mode: ProbabilityMode,
  seed: number,
  ringId: string,
  hitId: string,
  chance: number,
): boolean {
  if (chance <= 0) return false
  if (chance >= 1) return true
  if (mode === "random") return Math.random() < chance
  return deterministic01(seed, ringId, hitId, 0) < chance
}

/**
 * One realized cycle of audible hits. Does not mutate project state.
 * Seeded mode uses canonical `cycleIndex` 0. Random mode is this call’s draw.
 * Phases include rotation + swing (what you hear).
 */
export function captureCycle(state: ProjectState): CapturedCycle {
  const beatsPerCycle = cycleBeats(state)
  const hits: CapturedHit[] = []
  for (const ring of state.rings) {
    if (ring.muted) continue
    for (const hit of ring.hits) {
      if (!hit.enabled) continue
      if (!shouldCapture(state.probabilityMode, state.seed, ring.id, hit.id, hit.chance)) continue
      hits.push({
        phase: displayedPhase(ring, hit, beatsPerCycle),
        velocity: hit.velocity,
        ringId: ring.id,
        sound: ring.sound,
        midiNote: GM_DRUM_NOTES[ring.sound],
      })
    }
  }
  hits.sort((a, b) => a.phase - b.phase || a.ringId.localeCompare(b.ringId) || a.midiNote - b.midiNote)
  return {
    beatsPerBar: state.beatsPerBar,
    bars: state.bars,
    bpm: state.bpm,
    hits,
  }
}

export function captureCycleDuration(cycle: CapturedCycle): number {
  return cycleDurationSeconds(cycle.bpm, {
    beatsPerBar: cycle.beatsPerBar,
    bars: cycle.bars,
  })
}
