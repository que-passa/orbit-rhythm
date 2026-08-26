import {
  hitCellPhases,
  layoutIndexByRingId,
  PHASE_ZERO_ANGLE,
  ringLayout,
  stepIndexAtPhase,
} from "$lib/geometry"
import { displayedPhase, wrapPhase } from "$lib/generator"
import type { Hit, Ring } from "$lib/types"

/** Extra radial pad (viewBox units) so a ring remains pickable in the inter-lane gap. */
const RING_PICK_PAD = 4

/** Circular distance past which a drag pins the hit as manual. */
export const DRAG_PIN_THRESHOLD = 0.008

export function circularPhaseDistance(a: number, b: number): number {
  const d = Math.abs(wrapPhase(a) - wrapPhase(b))
  return Math.min(d, 1 - d)
}

export function pointerPhase(svg: SVGSVGElement, event: PointerEvent): number {
  const rect = svg.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * 600
  const y = ((event.clientY - rect.top) / rect.height) * 600
  const angle = Math.atan2(y - 300, x - 300) - PHASE_ZERO_ANGLE
  return wrapPhase(angle / (Math.PI * 2))
}

/** Step index for the grid cell containing this displayed phase (matches RingGroup / snap hits). */
export function subdivisionStepAt(ring: Ring, displayed: number): number {
  return stepIndexAtPhase(displayed, ring.resolution)
}

function phaseInSector(phase: number, start: number, end: number): boolean {
  const width = end - start
  if (width <= 0) return false
  const rel = wrapPhase(phase - start)
  return rel >= 0 && rel < width
}

/** Hit occupying the grid cell under this displayed phase, if any. */
export function hitAtDisplayedStep(ring: Ring, step: number, beatsPerCycle = 4): Hit | null {
  for (const hit of ring.hits) {
    if (subdivisionStepAt(ring, displayedPhase(ring, hit, beatsPerCycle)) === step) return hit
  }
  return null
}

export function nearestHitOnRing(ring: Ring, phase: number, beatsPerCycle = 4): Hit | null {
  if (!ring.snap) {
    for (const hit of ring.hits) {
      const { start, end } = hitCellPhases(ring, hit, beatsPerCycle)
      if (phaseInSector(phase, start, end)) return hit
    }
    return null
  }
  return hitAtDisplayedStep(ring, subdivisionStepAt(ring, phase), beatsPerCycle)
}

export function isNearSubdivision(ring: Ring, displayed: number): boolean {
  return ring.resolution > 0 && Number.isFinite(displayed)
}

/** Local (unrotated) phase of a hit snapped to the ring grid, if one occupies the cell. */
export function hitAtLocalPhase(ring: Ring, localPhase: number): Hit | null {
  const tolerance = 0.5 / Math.max(1, ring.resolution)
  for (const hit of ring.hits) {
    if (circularPhaseDistance(hit.phase, localPhase) <= tolerance) return hit
  }
  return null
}

/**
 * Pick the ring whose laid-out lane contains `distance` from the origin.
 * Uses role geometry, not `rings[]` order. If `selectedRingId` still contains the
 * pointer (with pick pad), keep it — close concentric lanes stay sticky.
 * `index` is the authoring/tab index.
 */
export function nearestRingAtRadius(
  rings: readonly Ring[],
  distance: number,
  selectedRingId: string | null = null,
): { ring: Ring; index: number } | null {
  const ringCount = rings.length
  if (ringCount === 0) return null
  const layoutById = layoutIndexByRingId(rings)

  if (selectedRingId) {
    const selectedIndex = rings.findIndex((ring) => ring.id === selectedRingId)
    if (selectedIndex >= 0) {
      const layoutIndex = layoutById.get(selectedRingId) ?? selectedIndex
      const { radius, laneHalf } = ringLayout(ringCount, layoutIndex)
      if (Math.abs(distance - radius) <= laneHalf + RING_PICK_PAD) {
        return { ring: rings[selectedIndex]!, index: selectedIndex }
      }
    }
  }

  let bestRing: Ring | null = null
  let bestIndex = -1
  let bestDelta = Number.POSITIVE_INFINITY
  let bestHalf = 0
  for (let index = 0; index < ringCount; index += 1) {
    const ring = rings[index]
    if (!ring) continue
    const layoutIndex = layoutById.get(ring.id) ?? index
    const { radius, laneHalf } = ringLayout(ringCount, layoutIndex)
    const delta = Math.abs(distance - radius)
    if (delta < bestDelta) {
      bestRing = ring
      bestIndex = index
      bestDelta = delta
      bestHalf = laneHalf
    }
  }
  if (!bestRing || bestDelta > bestHalf + RING_PICK_PAD) return null
  return { ring: bestRing, index: bestIndex }
}

export function nearestRingFromPointer(
  svg: SVGSVGElement,
  event: PointerEvent,
  rings: readonly Ring[],
  selectedRingId: string | null = null,
): { ring: Ring; phase: number; index: number } | null {
  const rect = svg.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * 600
  const y = ((event.clientY - rect.top) / rect.height) * 600
  const distance = Math.hypot(x - 300, y - 300)
  const pick = nearestRingAtRadius(rings, distance, selectedRingId)
  if (!pick) return null
  return { ring: pick.ring, phase: pointerPhase(svg, event), index: pick.index }
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || target.isContentEditable
}
