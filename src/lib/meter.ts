/**
 * Global meter frame + per-ring inheritance.
 *
 * Cycle duration is always global: bars × beatsPerBar quarter-notes at BPM.
 * Ring meter/subdivision overrides change that ring's step grid inside the
 * shared revolution (polymeter-style), not an independent loop length.
 */

/** Straight steps per beat: 1 = quarter, 2 = 8th, 4 = 16th, 8 = 32nd. */
export type Subdivision = 1 | 2 | 4 | 8

export interface MeterFrame {
  /** Time-signature numerator (denominator fixed as /4 in v1). */
  beatsPerBar: number
  subdivision: Subdivision
  /** When true, grid uses triplet spacing for the current subdivision (3:2 ratio). */
  triplet: boolean
  /** How many bars one revolution represents. */
  bars: number
}

export const DEFAULT_METER_FRAME: MeterFrame = {
  beatsPerBar: 4,
  subdivision: 4,
  triplet: false,
  bars: 1,
}

export const BEATS_PER_BAR_OPTIONS = [3, 4, 5, 6, 7, 8] as const
export const SUBDIVISION_OPTIONS: Subdivision[] = [1, 2, 4, 8]
export const BARS_OPTIONS = [1, 2, 4] as const

/** Soft cap so SVG cell count stays tractable (e.g. 4 bars × 4/4 × 32nd = 128). */
export const MAX_RESOLUTION = 128

export interface RingMeterFields {
  /** null = inherit global beatsPerBar. */
  beatsPerBar: number | null
  /** null = inherit global subdivision. */
  subdivision: Subdivision | null
  /** null = inherit global triplet flag. */
  triplet: boolean | null
}

export function clampBeatsPerBar(value: number): number {
  return Math.max(3, Math.min(8, Math.round(value)))
}

export function clampSubdivision(value: number): Subdivision {
  const rounded = Math.round(value)
  if (rounded <= 1) return 1
  if (rounded <= 2) return 2
  if (rounded <= 4) return 4
  return 8
}

export function clampBars(value: number): number {
  const rounded = Math.round(value)
  if (rounded <= 1) return 1
  if (rounded <= 2) return 2
  return 4
}

export function clampResolution(value: number): number {
  return Math.max(1, Math.min(MAX_RESOLUTION, Math.round(value)))
}

/** Triplet spacing only applies to even subdivisions (8th and finer). */
export function tripletAllowed(subdivision: Subdivision): boolean {
  return subdivision >= 2
}

export function normalizeMeterFrame(frame: MeterFrame): MeterFrame {
  const subdivision = clampSubdivision(frame.subdivision)
  const triplet = tripletAllowed(subdivision) ? Boolean(frame.triplet) : false
  return {
    beatsPerBar: clampBeatsPerBar(frame.beatsPerBar),
    subdivision,
    triplet,
    bars: clampBars(frame.bars),
  }
}

/** Quarter-note beats in one global revolution. */
export function cycleBeats(frame: Pick<MeterFrame, "beatsPerBar" | "bars">): number {
  return clampBeatsPerBar(frame.beatsPerBar) * clampBars(frame.bars)
}

/** Web Audio / MIDI cycle length in seconds. */
export function cycleDurationSeconds(
  bpm: number,
  frame: Pick<MeterFrame, "beatsPerBar" | "bars">,
): number {
  return (60 / Math.max(20, bpm)) * cycleBeats(frame)
}

export function effectiveBeatsPerBar(ring: RingMeterFields, frame: MeterFrame): number {
  return ring.beatsPerBar ?? normalizeMeterFrame(frame).beatsPerBar
}

export function effectiveSubdivision(ring: RingMeterFields, frame: MeterFrame): Subdivision {
  return ring.subdivision ?? normalizeMeterFrame(frame).subdivision
}

export function effectiveTriplet(ring: RingMeterFields, frame: MeterFrame): boolean {
  const normalized = normalizeMeterFrame(frame)
  const subdivision = effectiveSubdivision(ring, normalized)
  if (!tripletAllowed(subdivision)) return false
  return ring.triplet ?? normalized.triplet
}

/** Grid steps per beat after optional triplet spacing. */
export function effectiveStepsPerBeat(ring: RingMeterFields, frame: MeterFrame): number {
  const base = effectiveSubdivision(ring, frame)
  if (effectiveTriplet(ring, frame) && base >= 2) return (base / 2) * 3
  return base
}

/** Step count around the circle for this ring under the global frame. */
export function effectiveResolution(ring: RingMeterFields, frame: MeterFrame): number {
  const normalized = normalizeMeterFrame(frame)
  return clampResolution(
    effectiveBeatsPerBar(ring, normalized) *
      effectiveStepsPerBeat(ring, normalized) *
      normalized.bars,
  )
}

/** Steps between strong (beat-boundary) cells on a ring. */
export function stepsPerBeat(ring: RingMeterFields, frame: MeterFrame): number {
  return effectiveStepsPerBeat(ring, frame)
}

export function meterLabel(beatsPerBar: number): string {
  return `${clampBeatsPerBar(beatsPerBar)}/4`
}

export function subdivisionLabel(subdivision: Subdivision): string {
  switch (subdivision) {
    case 1:
      return "4th"
    case 2:
      return "8th"
    case 4:
      return "16th"
    case 8:
      return "32nd"
  }
}

/** Subdivision label including optional triplet modifier. */
export function subdivisionDisplayLabel(subdivision: Subdivision, triplet: boolean): string {
  const base = subdivisionLabel(subdivision)
  if (triplet && tripletAllowed(subdivision)) return `Trip ${base}`
  return base
}

export function barsLabel(bars: number): string {
  const n = clampBars(bars)
  return n === 1 ? "1 bar" : `${n} bars`
}
