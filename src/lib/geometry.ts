import { displayedPhase, wrapPhase } from "$lib/generator"
import { ringHitPadColors } from "$lib/ring-colors"
import { soundLayoutRank } from "$lib/roles"
import type { Hit, Ring } from "$lib/types"

/** Outer edge of the outermost ring (viewBox center = 300). */
export const RING_OUTER_RADIUS = 286
/** Inner edge of the innermost ring — keeps the hub clear. */
export const RING_INNER_RADIUS = 118
/** Background gap carved from each side of a ring slice. */
export const RING_SLICE_INSET = 4

/** Outer-rim stepped playhead band (outside the rings). */
export const PLAYHEAD_INNER_RADIUS = RING_OUTER_RADIUS + 4
export const PLAYHEAD_OUTER_RADIUS = RING_OUTER_RADIUS + 11

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))
}

export function chancePattern(chance: number): string {
  if (chance >= 0.7) return "chance75"
  if (chance >= 0.4) return "chance50"
  return "chance25"
}

/** SVG radians: phase 0 is 12 o'clock, increasing clockwise. */
export const PHASE_ZERO_ANGLE = -Math.PI / 2

export function markerCoordinates(phase: number, radius: number): { x: number; y: number } {
  const angle = phase * Math.PI * 2 + PHASE_ZERO_ANGLE
  return {
    x: 300 + Math.cos(angle) * radius,
    y: 300 + Math.sin(angle) * radius,
  }
}

/**
 * Step whose cell contains `phase` when cells are centered on their onset
 * (`step / n`), so step 0 sits at 12 o'clock rather than starting there.
 */
export function stepIndexAtPhase(phase: number, resolution: number): number {
  const steps = Math.max(1, resolution)
  return Math.floor(wrapPhase(phase + 0.5 / steps) * steps + 1e-9) % steps
}

/** Annular cell for one grid step, centered on the step onset. */
export function stepCellPhases(
  step: number,
  resolution: number,
  phaseGap = 0,
): { start: number; end: number } {
  const steps = Math.max(1, resolution)
  const cell = 1 / steps
  const index = ((Math.floor(step) % steps) + steps) % steps
  const start = index / steps - cell / 2 + phaseGap / 2
  return { start, end: start + cell - phaseGap }
}

/**
 * Spread [RING_INNER_RADIUS, RING_OUTER_RADIUS] evenly across rings (inner → outer).
 * `layoutIndex` 0 is the innermost lane. Do not pass authoring/tab index here —
 * use `layoutIndexByRingId` so role (not add-order) owns radius.
 * Selection must not be an input: radii change only when `ringCount` changes.
 */
export function ringLayout(ringCount: number, layoutIndex: number): { radius: number; laneHalf: number } {
  const n = Math.max(1, ringCount)
  const index = Math.max(0, Math.min(n - 1, layoutIndex))
  const slice = (RING_OUTER_RADIUS - RING_INNER_RADIUS) / n
  const inset = Math.min(RING_SLICE_INSET, slice * 0.18)
  const innerEdge = RING_INNER_RADIUS + index * slice + inset
  const outerEdge = RING_INNER_RADIUS + (index + 1) * slice - inset
  const radius = (outerEdge + innerEdge) / 2
  const laneHalf = Math.max(3, (outerEdge - innerEdge) / 2)
  return { radius, laneHalf }
}

/**
 * Geometry + tab order: kit-role rank (kick inner … hat outer), then add-order.
 * `rings[]` stays add-order for seeds; display/picking use this rank.
 * Live density/resolution must not reshuffle lanes.
 */
export function layoutIndexByRingId(rings: readonly Ring[]): Map<string, number> {
  const ordered = rings
    .map((ring, index) => ({ ring, index }))
    .sort((a, b) => {
      const rank = soundLayoutRank(a.ring.sound) - soundLayoutRank(b.ring.sound)
      if (rank !== 0) return rank
      return a.index - b.index
    })
  const map = new Map<string, number>()
  ordered.forEach((entry, layoutIndex) => {
    map.set(entry.ring.id, layoutIndex)
  })
  return map
}

export function ringLayoutFor(rings: readonly Ring[], ringId: string): { radius: number; laneHalf: number } {
  const layoutIndex = layoutIndexByRingId(rings).get(ringId) ?? 0
  return ringLayout(rings.length, layoutIndex)
}

/** Inner → outer. Same order as layer tabs (All, then inner…outer upward). `index` is add-order for accents/seeds. */
export function ringPaintOrder(
  rings: readonly Ring[],
): { ring: Ring; index: number; layoutIndex: number }[] {
  const layoutById = layoutIndexByRingId(rings)
  return rings
    .map((ring, index) => ({
      ring,
      index,
      layoutIndex: layoutById.get(ring.id) ?? index,
    }))
    .sort((a, b) => a.layoutIndex - b.layoutIndex)
}

/**
 * Left/Right tab cycle including All (object level).
 * Order: All ↔ inner ↔ … ↔ outer ↔ All. `null` is All.
 */
export function adjacentRingSelection(
  rings: readonly Ring[],
  selectedRingId: string | null,
  delta: -1 | 1,
): string | null {
  const order = ringPaintOrder(rings)
  if (order.length === 0) return null
  const current = selectedRingId
    ? order.findIndex((item) => item.ring.id === selectedRingId)
    : -1
  const pos = current < 0 ? 0 : current + 1
  const next = (pos + delta + order.length + 1) % (order.length + 1)
  return next === 0 ? null : (order[next - 1]?.ring.id ?? null)
}

/** Active hits fill the subdivision cell as fixed-size pads (velocity → brightness, not size). */
export function hitPadBounds(laneHalf: number, radius: number): { inner: number; outer: number } {
  const pad = Math.max(1.35, laneHalf * 0.11)
  return {
    inner: radius - laneHalf + pad,
    outer: radius + laneHalf - pad,
  }
}

export function hitPadGradientId(hitId: string): string {
  return `pad-${hitId.replace(/[^a-zA-Z0-9_-]/g, "")}`
}

export function hitPadVelocityMaskId(hitId: string): string {
  return `vel-mask-${hitId.replace(/[^a-zA-Z0-9_-]/g, "")}`
}


/** Soft light centered in the pad cell. */
export function hitPadLightCenter(
  startPhase: number,
  endPhase: number,
  inner: number,
  outer: number,
): { x: number; y: number; r: number } {
  const span = Math.max(0.0001, endPhase - startPhase)
  const midPhase = startPhase + span * 0.5
  const midRadius = (inner + outer) / 2
  const { x, y } = markerCoordinates(midPhase, midRadius)
  const chord = span * Math.PI * 2 * midRadius
  const radial = outer - inner
  const r = Math.max(4, Math.max(chord, radial) * 0.92)
  return { x, y, r }
}

export interface HitPadGradientParams {
  id: string
  cx: number
  cy: number
  r: number
  colors: { highlight: string; face: string; shade: string }
}

export function hitPadGradientParams(
  hitId: string,
  velocity: number,
  startPhase: number,
  endPhase: number,
  inner: number,
  outer: number,
  accent: string,
): HitPadGradientParams {
  const light = hitPadLightCenter(startPhase, endPhase, inner, outer)
  return {
    id: hitPadGradientId(hitId),
    cx: light.x,
    cy: light.y,
    r: light.r,
    colors: ringHitPadColors(accent, velocity),
  }
}

export interface HitPadVelocityLabelLayout {
  maskId: string
  label: string
  x: number
  y: number
  pillW: number
  pillH: number
  rx: number
  lightX: number
  lightY: number
  fontSize: number
}

/** In-pad velocity readout layout (pill + cut-out digits). */
export function hitPadVelocityLabelLayout(
  hitId: string,
  label: string,
  startPhase: number,
  endPhase: number,
  inner: number,
  outer: number,
): HitPadVelocityLabelLayout {
  const light = hitPadLightCenter(startPhase, endPhase, inner, outer)
  const span = Math.max(0.0001, endPhase - startPhase)
  const midRadius = (inner + outer) / 2
  const chord = span * Math.PI * 2 * midRadius
  const radial = Math.max(1, outer - inner)
  const fontSize = Math.max(6, Math.min(11, Math.min(chord * 0.42, radial * 0.55)))
  const padX = fontSize * 0.42
  const padY = fontSize * 0.26
  const textWidth = label.length * fontSize * 0.58
  const pillW = Math.max(fontSize * 1.8, textWidth + padX * 2)
  const pillH = fontSize + padY * 2
  const rx = pillH / 2
  return {
    maskId: hitPadVelocityMaskId(hitId),
    label,
    x: light.x - pillW / 2,
    y: light.y - pillH / 2,
    pillW,
    pillH,
    rx,
    lightX: light.x,
    lightY: light.y,
    fontSize,
  }
}

/**
 * Annular sector for one subdivision cell.
 * Phase increases clockwise from 12 o'clock; step 0 is centered there.
 */
export function annularSectorPath(
  innerRadius: number,
  outerRadius: number,
  startPhase: number,
  endPhase: number,
): string {
  const span = Math.max(0.0001, endPhase - startPhase)
  if (span >= 1 - 1e-9) {
    const mid = startPhase + 0.5
    return `${annularSectorPath(innerRadius, outerRadius, startPhase, mid)} ${annularSectorPath(innerRadius, outerRadius, mid, startPhase + 1)}`
  }
  const outerStart = markerCoordinates(startPhase, outerRadius)
  const outerEnd = markerCoordinates(endPhase, outerRadius)
  const innerEnd = markerCoordinates(endPhase, innerRadius)
  const innerStart = markerCoordinates(startPhase, innerRadius)
  const largeArc = span > 0.5 ? 1 : 0
  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius.toFixed(2)} ${outerRadius.toFixed(2)} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerRadius.toFixed(2)} ${innerRadius.toFixed(2)} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ")
}

export function hitCellPhases(
  ring: Ring,
  hit: Hit,
  beatsPerCycle = 4,
): { start: number; end: number } {
  const cell = 1 / Math.max(1, ring.resolution)
  // Cells are locked to the global cycle and centered on their onset, so
  // beat 1 / step 0 sits at 12 o'clock. Swing then rotation offset hits
  // inside that fixed grid; the grid does not spin.
  const displayed = displayedPhase(ring, hit, beatsPerCycle)
  if (ring.snap) {
    return stepCellPhases(stepIndexAtPhase(displayed, ring.resolution), ring.resolution)
  }
  return { start: displayed - cell / 2, end: displayed + cell / 2 }
}

/** Display velocity in the same percent form as the hit inspector knob. */
export function velocityPercentLabel(velocity: number): string {
  return `${Math.round(clamp(velocity, 0, 1) * 100)}%`
}

/** Steps lock to the outermost ring grid so motion matches that subdivision. */
export function playheadStepCount(resolution: number): number {
  return Math.max(1, resolution)
}

export function playheadCellPhases(
  phase: number,
  resolution: number,
): { start: number; end: number } {
  const steps = playheadStepCount(resolution)
  const cell = 1 / steps
  const phaseGap = Math.min(cell * 0.06, 0.004)
  return stepCellPhases(stepIndexAtPhase(phase, steps), steps, phaseGap)
}

/** CSS conic `from` angle so the hub's first cell is centered on 12 o'clock. */
export function playheadOriginDegrees(resolution: number): number {
  return -180 / playheadStepCount(resolution)
}

export function playheadArcPath(phase: number, resolution: number): string {
  const { start, end } = playheadCellPhases(phase, resolution)
  return annularSectorPath(PLAYHEAD_INNER_RADIUS, PLAYHEAD_OUTER_RADIUS, start, end)
}

/** Cumulative hub-rim progress 0–100: phase 0 → end of the active step (inclusive). */
export function playheadProgressPercent(phase: number, resolution: number): number {
  const steps = playheadStepCount(resolution)
  const step = stepIndexAtPhase(phase, steps)
  return ((step + 1) / steps) * 100
}
