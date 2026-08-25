import { hitCellPhases, ringLayout } from "$lib/geometry"
import { displayedPhase, wrapPhase } from "$lib/generator"
import type { Hit, Ring } from "$lib/types"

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
  const angle = Math.atan2(y - 300, x - 300) + Math.PI / 2
  return wrapPhase(angle / (Math.PI * 2))
}

/** Step index for the grid cell containing this displayed phase (matches RingGroup / snap hits). */
export function subdivisionStepAt(ring: Ring, displayed: number): number {
  const steps = Math.max(1, ring.resolution)
  return Math.floor(wrapPhase(displayed) * steps + 1e-9) % steps
}

function phaseInSector(phase: number, start: number, end: number): boolean {
  const width = end - start
  if (width <= 0) return false
  const rel = wrapPhase(phase - start)
  return rel >= 0 && rel < width
}

/** Hit occupying the grid cell under this displayed phase, if any. */
export function hitAtDisplayedStep(ring: Ring, step: number): Hit | null {
  for (const hit of ring.hits) {
    if (subdivisionStepAt(ring, displayedPhase(ring, hit)) === step) return hit
  }
  return null
}

export function nearestHitOnRing(ring: Ring, phase: number): Hit | null {
  if (!ring.snap) {
    for (const hit of ring.hits) {
      const { start, end } = hitCellPhases(ring, hit)
      if (phaseInSector(phase, start, end)) return hit
    }
    return null
  }
  return hitAtDisplayedStep(ring, subdivisionStepAt(ring, phase))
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

export function nearestRingFromPointer(
  svg: SVGSVGElement,
  event: PointerEvent,
  rings: Ring[],
): { ring: Ring; phase: number; index: number } | null {
  const rect = svg.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * 600
  const y = ((event.clientY - rect.top) / rect.height) * 600
  const distance = Math.hypot(x - 300, y - 300)
  const ringCount = rings.length
  let bestRing: Ring | null = null
  let bestIndex = -1
  let bestDelta = Number.POSITIVE_INFINITY
  let bestHalf = 0
  for (let index = 0; index < ringCount; index += 1) {
    const ring = rings[index]
    const { radius, laneHalf } = ringLayout(ringCount, index)
    const delta = Math.abs(distance - radius)
    if (delta < bestDelta) {
      bestRing = ring
      bestIndex = index
      bestDelta = delta
      bestHalf = laneHalf
    }
  }
  // Accept hits anywhere in the ring’s radial slice (small pad for easier picking).
  if (!bestRing || bestDelta > bestHalf + 4) return null
  return { ring: bestRing, phase: pointerPhase(svg, event), index: bestIndex }
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || target.isContentEditable
}
