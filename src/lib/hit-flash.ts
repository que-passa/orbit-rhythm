/** Visual feedback when a scheduled hit actually sounds. */

import type { OrbitHitFiredDetail } from "./types"

declare global {
  interface WindowEventMap {
    "orbit-hit-fired": CustomEvent<OrbitHitFiredDetail>
  }
}

/** Last user-tuned envelope: short peak hold, then ease-out. */
const FLASH_MS = 200
const PEAK_HOLD = 0.15
const PEAK_BRIGHTNESS = 1.72
const PEAK_SATURATE = 1.28
const PEAK_SEPIA = 0.18

const pads = new Map<string, Element>()

function padKey(ringId: string, hitId: string): string {
  return `${ringId}\0${hitId}`
}

function onHitFired(event: Event): void {
  const detail = (event as CustomEvent<OrbitHitFiredDetail>).detail
  if (!detail) return
  const marker = pads.get(padKey(detail.ringId, detail.hitId))
  if (marker) flashFiredHit(marker)
}

/**
 * Lift brightness/tint while keeping the rest of the computed filter list
 * (drop-shadows, selection glow) so WAAPI can interpolate instead of snapping.
 */
export function peakHitFlashFilter(rest: string): string {
  return rest
    .replace(/brightness\([^)]*\)/, `brightness(${PEAK_BRIGHTNESS})`)
    .replace(/saturate\([^)]*\)/, `saturate(${PEAK_SATURATE})`)
    .replace(/sepia\([^)]*\)/, `sepia(${PEAK_SEPIA})`)
}

export function flashFiredHit(marker: Element): void {
  const rest = getComputedStyle(marker).filter
  if (!rest || rest === "none") return
  const peak = peakHitFlashFilter(rest)
  if (peak === rest) return
  for (const animation of marker.getAnimations()) animation.cancel()
  marker.animate(
    [
      { filter: peak, offset: 0 },
      { filter: peak, offset: PEAK_HOLD },
      { filter: rest, offset: 1 },
    ],
    { duration: FLASH_MS, easing: "ease-out" },
  )
}

/** Register a hit pad so realized fires can flash it. One window listener for all pads. */
export function registerFiredHitPad(ringId: string, hitId: string, node: Element): () => void {
  const key = padKey(ringId, hitId)
  const wasEmpty = pads.size === 0
  pads.set(key, node)
  if (wasEmpty) window.addEventListener("orbit-hit-fired", onHitFired)
  return () => {
    if (pads.get(key) === node) pads.delete(key)
    if (pads.size === 0) window.removeEventListener("orbit-hit-fired", onHitFired)
  }
}
