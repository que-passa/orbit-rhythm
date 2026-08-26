/**
 * Geometric evenness and LHL syncopation oracles.
 *
 * Evenness: Toussaint pairwise chord lengths on the unit circle, normalized
 * so a regular k-gon scores 1. Syncopation: Longuet-Higgins & Lee (1984) —
 * a note is syncopated when a stronger metrical position after it is a rest,
 * scored as weight(rest) − weight(onset) for the first such rest.
 *
 * These feed Groove's away-pole necklace test and density/park scoring.
 * They have no DOM / Svelte / Nexus imports.
 */

import { metricWeight } from "./meter-weight"

function wrapStep(step: number, steps: number): number {
  const n = Math.max(1, Math.round(steps))
  const s = Math.round(step)
  return ((s % n) + n) % n
}

function uniqueSortedOnsets(onsets: readonly number[], steps: number): number[] {
  const n = Math.max(1, Math.round(steps))
  const seen = new Set<number>()
  const unique: number[] = []
  for (const raw of onsets) {
    const step = wrapStep(raw, n)
    if (!seen.has(step)) {
      seen.add(step)
      unique.push(step)
    }
  }
  unique.sort((a, b) => a - b)
  return unique
}

/** Unit-circle chord between two grid steps. */
function chordLength(a: number, b: number, steps: number): number {
  const n = Math.max(1, Math.round(steps))
  const d = Math.min(Math.abs(a - b), n - Math.abs(a - b))
  return 2 * Math.sin((Math.PI * d) / n)
}

/** Mean pairwise chord of k equally spaced points on the unit circle. */
function regularPolygonMeanChord(k: number): number {
  if (k <= 1) return 1
  let sum = 0
  let pairs = 0
  for (let i = 0; i < k; i += 1) {
    for (let j = i + 1; j < k; j += 1) {
      const circ = Math.min(j - i, k - (j - i))
      sum += 2 * Math.sin((Math.PI * circ) / k)
      pairs += 1
    }
  }
  return sum / pairs
}

/**
 * Toussaint evenness in (0, 1]: mean pairwise unit-circle chord divided by
 * the regular k-gon mean. Empty / single-onset patterns score 1.
 */
export function evenness(onsets: readonly number[], steps: number): number {
  const n = Math.max(1, Math.round(steps))
  const pts = uniqueSortedOnsets(onsets, n)
  const k = pts.length
  if (k <= 1) return 1

  let sum = 0
  let pairs = 0
  for (let i = 0; i < k; i += 1) {
    for (let j = i + 1; j < k; j += 1) {
      sum += chordLength(pts[i], pts[j], n)
      pairs += 1
    }
  }
  const mean = sum / pairs
  const ideal = regularPolygonMeanChord(k)
  return Math.max(0, Math.min(1, mean / ideal))
}

/**
 * Forward inter-onset intervals in steps, including the wrap-around gap.
 * Empty / single onset: `[steps]` (the whole cycle) or `[]` if no onsets.
 */
export function interOnsetIntervals(onsets: readonly number[], steps: number): number[] {
  const n = Math.max(1, Math.round(steps))
  const pts = uniqueSortedOnsets(onsets, n)
  if (pts.length === 0) return []
  if (pts.length === 1) return [n]
  const gaps: number[] = []
  for (let i = 0; i < pts.length; i += 1) {
    const next = pts[(i + 1) % pts.length]
    const gap = i + 1 === pts.length ? next + n - pts[i] : next - pts[i]
    gaps.push(gap)
  }
  return gaps
}

/**
 * Canonical interval necklace: the lexicographically smallest rotation of
 * the wrapping gap vector. Two k-sets that differ only by rotation share a key.
 * Reversal is a different necklace unless the gap vector is a circular palindrome.
 */
export function intervalNecklaceKey(onsets: readonly number[], steps: number): string {
  const gaps = interOnsetIntervals(onsets, steps)
  if (gaps.length === 0) return ""
  let best = gaps.join(",")
  for (let i = 1; i < gaps.length; i += 1) {
    const rotated = [...gaps.slice(i), ...gaps.slice(0, i)].join(",")
    if (rotated < best) best = rotated
  }
  return best
}

/** True when A and B are the same rhythm up to rotation (identical IOI necklace). */
export function sameIntervalNecklace(
  a: readonly number[],
  b: readonly number[],
  steps: number,
): boolean {
  return intervalNecklaceKey(a, steps) === intervalNecklaceKey(b, steps)
}

export type SyncopationMeter = {
  beatsPerBar: number
  stepsPerBeat: number
}

/**
 * LHL 1984 syncopation: for each onset, scan forward to the next onset
 * (circular). The first rest that is metrically stronger adds
 * weight(rest) − weight(onset). Deterministic; independent of evaluation order.
 */
export function syncopationScore(
  onsets: readonly number[],
  steps: number,
  meter: SyncopationMeter,
): number {
  const n = Math.max(1, Math.round(steps))
  const pts = uniqueSortedOnsets(onsets, n)
  if (pts.length === 0) return 0

  const occupied = new Set(pts)
  let score = 0
  for (let i = 0; i < pts.length; i += 1) {
    const onset = pts[i]
    const onsetWeight = metricWeight(onset, n, meter.beatsPerBar, meter.stepsPerBeat)
    const next = pts[(i + 1) % pts.length]
    let cursor = (onset + 1) % n
    while (cursor !== next) {
      if (!occupied.has(cursor)) {
        const restWeight = metricWeight(cursor, n, meter.beatsPerBar, meter.stepsPerBeat)
        if (restWeight > onsetWeight) {
          score += restWeight - onsetWeight
          break
        }
      }
      cursor = (cursor + 1) % n
      if (cursor === (onset + 1) % n) break
    }
  }
  return score
}
