/**
 * LHL-style metrical weight and beat/backbeat predicates.
 *
 * Weights follow the *effective* step grid (including triplet stepsPerBeat),
 * not an assumed 16th-note grid. Groove (Slice 1), generated velocity (Slice 2),
 * and density park/restore (Slice 3) all use this hierarchy.
 *
 * Source fact: Longuet-Higgins & Lee (1984) assign hierarchical pulse weights
 * so the bar downbeat is strongest. Project inference: binary meters split by 2;
 * triplet beat grids (stepsPerBeat divisible by 3) split the beat by 3.
 */

function wrapIndex(step: number, resolution: number): number {
  const n = Math.max(1, Math.round(resolution))
  const s = Math.round(step)
  return ((s % n) + n) % n
}

function barLength(beatsPerBar: number, stepsPerBeat: number): number {
  return Math.max(1, Math.round(beatsPerBar)) * Math.max(1, stepsPerBeat)
}

function posInBar(step: number, resolution: number, beatsPerBar: number, stepsPerBeat: number): number {
  return wrapIndex(step, resolution) % barLength(beatsPerBar, stepsPerBeat)
}

/** Nested pulse periods, coarse → fine, unique. */
export function metricalPeriods(beatsPerBar: number, stepsPerBeat: number): number[] {
  const bpb = Math.max(1, Math.round(beatsPerBar))
  const spb = Math.max(1, stepsPerBeat)
  const barLen = bpb * spb
  const periods: number[] = []
  const add = (period: number): void => {
    if (period >= 1 && Number.isInteger(period) && !periods.includes(period)) {
      periods.push(period)
    }
  }

  add(barLen)
  if (bpb % 2 === 0) add(barLen / 2)
  add(spb)

  let span = spb
  if (span % 3 === 0 && span % 2 !== 0) {
    while (span % 3 === 0 && span > 1) {
      span /= 3
      add(span)
    }
  } else if (span % 3 === 0 && span % 2 === 0) {
    span /= 2
    add(span)
    while (span % 3 === 0 && span > 1) {
      span /= 3
      add(span)
    }
    while (span % 2 === 0 && span > 1) {
      span /= 2
      add(span)
    }
  } else {
    while (span % 2 === 0 && span > 1) {
      span /= 2
      add(span)
    }
  }
  add(1)
  return periods
}

/**
 * Hierarchical pulse weight at `step`. Downbeat of the bar is always highest.
 * Returns a positive integer (number of metrical levels that include the step).
 */
export function metricWeight(
  step: number,
  resolution: number,
  beatsPerBar: number,
  stepsPerBeat: number,
): number {
  const pos = posInBar(step, resolution, beatsPerBar, stepsPerBeat)
  const periods = metricalPeriods(beatsPerBar, stepsPerBeat)
  let weight = 0
  for (const period of periods) {
    if (pos % period === 0) weight += 1
  }
  return weight
}

export function maxMetricWeight(resolution: number, beatsPerBar: number, stepsPerBeat: number): number {
  return metricWeight(0, resolution, beatsPerBar, stepsPerBeat)
}

/** Weight in (0, 1], with the bar downbeat at 1. */
export function normalizedMetricWeight(
  step: number,
  resolution: number,
  beatsPerBar: number,
  stepsPerBeat: number,
): number {
  const max = maxMetricWeight(resolution, beatsPerBar, stepsPerBeat)
  return metricWeight(step, resolution, beatsPerBar, stepsPerBeat) / max
}

/**
 * Floor of the default generated-velocity range. Downbeat maps near
 * `VELOCITY_BASE_MIN + VELOCITY_BASE_SPAN` before the seeded residual.
 */
export const VELOCITY_BASE_MIN = 0.52
/** Weight contribution so the bar downbeat base is 0.92. */
export const VELOCITY_BASE_SPAN = 0.4
/** Full residual span (~±0.05). Metric weight remains the audible signal. */
export const VELOCITY_RESIDUAL_SPAN = 0.1

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

/**
 * Default generated velocity from LHL weight, before the seeded residual.
 * Bar downbeat is brightest; weakest tatums stay clearly below it.
 */
export function baseVelocityFromWeight(
  step: number,
  resolution: number,
  beatsPerBar: number,
  stepsPerBeat: number,
): number {
  return (
    VELOCITY_BASE_MIN +
    VELOCITY_BASE_SPAN * normalizedMetricWeight(step, resolution, beatsPerBar, stepsPerBeat)
  )
}

/**
 * Generated velocity: metrical base plus a narrow residual from `residual01` in [0, 1).
 * Groove/Busy morphs must not call this for existing hits.
 */
export function generatedVelocity(
  step: number,
  resolution: number,
  beatsPerBar: number,
  stepsPerBeat: number,
  residual01: number,
): number {
  const residual = (residual01 - 0.5) * VELOCITY_RESIDUAL_SPAN
  return clamp01(baseVelocityFromWeight(step, resolution, beatsPerBar, stepsPerBeat) + residual)
}

export function isBarDownbeat(
  step: number,
  resolution: number,
  beatsPerBar: number,
  stepsPerBeat: number,
): boolean {
  return posInBar(step, resolution, beatsPerBar, stepsPerBeat) === 0
}

export function isBeatStep(
  step: number,
  resolution: number,
  beatsPerBar: number,
  stepsPerBeat: number,
): boolean {
  const spb = Math.max(1, stepsPerBeat)
  return posInBar(step, resolution, beatsPerBar, stepsPerBeat) % spb === 0
}

/**
 * Backbeat in v1 simple/compound 3–8/4 frames.
 * 4/4 and 8/4: beats 2 and 4 of each 4-group. 3/4: beat 2. 6/4: beat 4.
 * 5/4: beat 4. 7/4: beats 4 and 6.
 */
export function isBackbeatStep(
  step: number,
  resolution: number,
  beatsPerBar: number,
  stepsPerBeat: number,
): boolean {
  if (!isBeatStep(step, resolution, beatsPerBar, stepsPerBeat)) return false
  const spb = Math.max(1, stepsPerBeat)
  const bpb = Math.max(1, Math.round(beatsPerBar))
  const beat = Math.floor(posInBar(step, resolution, beatsPerBar, stepsPerBeat) / spb)
  switch (bpb) {
    case 3:
      return beat === 1
    case 5:
      return beat === 3
    case 6:
      return beat === 3
    case 7:
      return beat === 3 || beat === 5
    default:
      return beat % 2 === 1
  }
}

/**
 * Eighth-note “and” of the beat on binary grids (mid-beat).
 * On triplet grids, the last third of the beat (“let”).
 */
export function isAndStep(
  step: number,
  resolution: number,
  beatsPerBar: number,
  stepsPerBeat: number,
): boolean {
  const spb = Math.max(1, stepsPerBeat)
  const posInBeat = posInBar(step, resolution, beatsPerBar, stepsPerBeat) % spb
  if (spb % 2 === 0) return posInBeat === spb / 2
  if (spb % 3 === 0) return posInBeat === (2 * spb) / 3
  return false
}
