/**
 * Soft per-role step scores for kit voices (D1, D3).
 *
 * Scores rank free steps; they never refuse a density target. Pins always win.
 * Groove cluster pole, density growth (Slice 1), and density park (Slice 3) use these.
 */

import {
  effectiveBeatsPerBar,
  effectiveStepsPerBeat,
  DEFAULT_METER_FRAME,
  type MeterFrame,
  type RingMeterFields,
} from "./meter"
import {
  isAndStep,
  isBackbeatStep,
  isBarDownbeat,
  isBeatStep,
  normalizedMetricWeight,
} from "./meter-weight"
import type { SoundKind } from "./types"

export type RoleMeter = {
  resolution: number
  beatsPerBar: number
  stepsPerBeat: number
}

function meterArgs(meter: RoleMeter): [number, number, number] {
  return [meter.resolution, meter.beatsPerBar, meter.stepsPerBeat]
}

export function roleMeterForRing(
  ring: RingMeterFields & { resolution: number },
  frame: MeterFrame = DEFAULT_METER_FRAME,
): RoleMeter {
  return {
    resolution: ring.resolution,
    beatsPerBar: effectiveBeatsPerBar(ring, frame),
    stepsPerBeat: effectiveStepsPerBeat(ring, frame),
  }
}

/**
 * Preference in ~[0, 1] for placing a hit of `sound` on `step`.
 * Higher is more characteristic for that voice.
 */
export function roleStepScore(sound: SoundKind, step: number, meter: RoleMeter): number {
  const args = meterArgs(meter)
  const beat = isBeatStep(step, ...args)
  const back = isBackbeatStep(step, ...args)
  const and = isAndStep(step, ...args)
  const downbeat = isBarDownbeat(step, ...args)
  const weight = normalizedMetricWeight(step, ...args)

  switch (sound) {
    case "kick":
      if (downbeat) return 1
      if (beat) return 0.55 + 0.35 * weight
      return 0.08 + 0.12 * weight
    case "snare":
    case "clap":
      if (back) return 1
      if (and) return 0.35
      if (beat) return 0.12
      return 0.2
    case "hat":
      if (and) return 1
      if (!beat) return 0.72
      if (downbeat) return 0.22
      return 0.48
    case "tom":
      if (downbeat) return 1
      if (beat) return 0.7 + 0.2 * weight
      return 0.1
    case "rim":
      if (and) return 1
      if (!beat) return 0.65
      return 0.15
  }
}

/**
 * Inner → outer visual rank (D7). Lower is closer to the hub.
 * Kick stays inner (slow/sparse); hats sit outward (fast/dense). Tabs follow the same rank.
 */
export const SOUND_LAYOUT_RANK: Record<SoundKind, number> = {
  kick: 0,
  tom: 1,
  snare: 2,
  clap: 3,
  rim: 4,
  hat: 5,
}

export function soundLayoutRank(sound: SoundKind): number {
  return SOUND_LAYOUT_RANK[sound]
}

/** Rank `steps` high-to-low for this role; ties break by step index. */
export function rankStepsForRole(sound: SoundKind, steps: readonly number[], meter: RoleMeter): number[] {
  return [...steps].sort((a, b) => {
    const diff = roleStepScore(sound, b, meter) - roleStepScore(sound, a, meter)
    if (diff !== 0) return diff
    return a - b
  })
}
