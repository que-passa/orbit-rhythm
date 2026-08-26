import {
  densityTarget,
  isDensityOverConstrained,
  wrapPhase,
} from "$lib/generator"
import {
  effectiveBeatsPerBar,
  effectiveSubdivision,
  effectiveTriplet,
  meterLabel,
  subdivisionDisplayLabel,
  type MeterFrame,
} from "$lib/meter"
import type { Ring } from "$lib/types"

export const KNOB_DRAG_PX = 90
/** Finer vertical drag for continuous phase so small motions still register. */
export const ROTATE_KNOB_DRAG_PX = 160
export const ROTATION_STEP = 0.002

export const SOUND_OPTIONS = ["kick", "snare", "hat", "clap", "tom", "rim"] as const

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))
}

export function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function knobAngle(value: number, min: number, max: number): number {
  const span = Math.max(1e-9, max - min)
  return -135 + clamp((value - min) / span, 0, 1) * 270
}

export function knobNorm(value: number, min: number, max: number): number {
  return clamp((value - min) / Math.max(1e-9, max - min), 0, 1)
}

export function quantize(value: number, min: number, max: number, step: number): number {
  if (step <= 0) return clamp(value, min, max)
  const stepped = Math.round((value - min) / step) * step + min
  const decimals = String(step).includes(".") ? (String(step).split(".")[1]?.length ?? 0) : 0
  const rounded = Number(stepped.toFixed(decimals))
  return clamp(rounded, min, max)
}

export function densityLabel(ring: Ring): string {
  const target = densityTarget(ring)
  if (isDensityOverConstrained(ring)) {
    return `${target} · keeping ${ring.hits.length}`
  }
  return String(ring.density)
}

export function rotationLabel(phase: number): string {
  return `${Math.round(wrapPhase(phase) * 360)}°`
}

export const SWING_STEP = 0.01

export function swingLabel(swing: number): string {
  const pct = Math.round(Math.abs(swing) * 100)
  if (pct === 0) return "0%"
  return swing > 0 ? `+${pct}%` : `−${pct}%`
}

/** UI Groove amount: 0 = even, 1 = characteristic. Storage `distribution` remains evenness. */
export function toGrooveAmount(distribution: number): number {
  return clamp(1 - distribution, 0, 1)
}

export function fromGrooveAmount(grooveAmount: number): number {
  return clamp(1 - grooveAmount, 0, 1)
}

export function grooveAmountLabel(distribution: number): string {
  return `${Math.round(toGrooveAmount(distribution) * 100)}%`
}

/** True when removing the ring would discard manual or pinned work. */
export function ringHasAuthoredData(ring: Ring): boolean {
  if (ring.beatsPerBar !== null || ring.subdivision !== null || ring.triplet !== null) return true
  if (ring.latentHits.length > 0) return true
  if (ring.mutateSnapshot) return true
  return ring.hits.some((hit) => hit.pinned || hit.source === "manual")
}

export function ringGridCaption(ring: Ring, frame: MeterFrame): string {
  const meter = meterLabel(effectiveBeatsPerBar(ring, frame))
  const subdiv = subdivisionDisplayLabel(
    effectiveSubdivision(ring, frame),
    effectiveTriplet(ring, frame),
  )
  const followMeter = ring.beatsPerBar === null
  const followSub = ring.subdivision === null
  const followTrip = ring.triplet === null
  const lock =
    followMeter && followSub && followTrip
      ? "follows global"
      : followMeter || followSub || followTrip
        ? "partial override"
        : "overridden"
  return `${meter} · ${subdiv} · ${ring.resolution} steps · ${lock}`
}

export function isRotateField(field: string): boolean {
  return field === "rotation" || field === "global-rotation"
}

export function isFineDragField(field: string): boolean {
  return isRotateField(field) || field === "swing" || field === "global-swing"
}
