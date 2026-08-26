import { describe, expect, it } from "vitest"
import { displayedPhase } from "../src/lib/generator"
import { makeDefaultRing } from "../src/lib/generator"
import { ringLayoutFor } from "../src/lib/geometry"
import {
  hitAtDisplayedStep,
  nearestHitOnRing,
  nearestRingAtRadius,
  subdivisionStepAt,
} from "../src/lib/pointer"
import type { Hit } from "../src/lib/types"

function ringWithResolution(resolution: number) {
  return { ...makeDefaultRing(0, 42), resolution, rotation: 0, snap: true as const }
}

function manualHit(id: string, step: number, resolution: number): Hit {
  return {
    id,
    phase: step / resolution,
    velocity: 0.8,
    chance: 1,
    enabled: true,
    pinned: true,
    source: "manual",
    grooveResidual: 0,
  }
}

describe("subdivisionStepAt", () => {
  it("uses centered cells so step 0 sits at 12 o'clock", () => {
    const ring = ringWithResolution(16)
    expect(subdivisionStepAt(ring, 0)).toBe(0)
    expect(subdivisionStepAt(ring, 0.03)).toBe(0)
    expect(subdivisionStepAt(ring, 0.032)).toBe(1)
    expect(subdivisionStepAt(ring, 0.0625)).toBe(1)
    expect(subdivisionStepAt(ring, 0.97)).toBe(0)
  })

  it("stays precise at higher resolutions", () => {
    const ring = ringWithResolution(32)
    expect(subdivisionStepAt(ring, 0)).toBe(0)
    expect(subdivisionStepAt(ring, 0.015)).toBe(0)
    expect(subdivisionStepAt(ring, 0.016)).toBe(1)
    expect(subdivisionStepAt(ring, 0.03125)).toBe(1)
  })

  it("maps displayed clicks to the fixed grid when hits are rotated", () => {
    const ring = { ...ringWithResolution(16), rotation: 1 / 16 }
    const hit = manualHit("a", 0, 16)
    expect(subdivisionStepAt(ring, displayedPhase(ring, hit))).toBe(1)
    expect(subdivisionStepAt(ring, 0.0625)).toBe(1)
    expect(subdivisionStepAt(ring, 0)).toBe(0)
  })
})

describe("nearestHitOnRing", () => {
  it("selects the hit in the clicked cell, not a neighbor", () => {
    const ring = {
      ...ringWithResolution(16),
      hits: [manualHit("a", 0, 16), manualHit("b", 1, 16)],
    }
    expect(nearestHitOnRing(ring, 0)?.id).toBe("a")
    expect(nearestHitOnRing(ring, 0.06)?.id).toBe("b")
  })

  it("finds hits by displayed step when the ring is rotated", () => {
    const ring = {
      ...ringWithResolution(16),
      rotation: 1 / 16,
      hits: [manualHit("a", 0, 16)],
    }
    expect(nearestHitOnRing(ring, displayedPhase(ring, ring.hits[0]!))?.id).toBe("a")
    expect(nearestHitOnRing(ring, 0)).toBeNull()
  })
})

describe("hitAtDisplayedStep", () => {
  it("returns the occupant of a grid step", () => {
    const ring = {
      ...ringWithResolution(16),
      hits: [manualHit("kick", 3, 16)],
    }
    expect(hitAtDisplayedStep(ring, 3)?.id).toBe("kick")
    expect(hitAtDisplayedStep(ring, 4)).toBeNull()
  })
})

describe("nearestRingAtRadius", () => {
  it("picks by role layout, not array order", () => {
    const kick = makeDefaultRing(0, 8)
    const snare = makeDefaultRing(1, 8)
    const hat = makeDefaultRing(2, 8)
    const rings = [hat, kick, snare]
    const kickR = ringLayoutFor(rings, kick.id).radius
    const hatR = ringLayoutFor(rings, hat.id).radius

    expect(nearestRingAtRadius(rings, kickR)?.ring.id).toBe(kick.id)
    expect(nearestRingAtRadius(rings, hatR)?.ring.id).toBe(hat.id)
    expect(nearestRingAtRadius(rings, kickR)?.index).toBe(1)
  })

  it("keeps the selected ring on the overlapping pick-pad boundary", () => {
    const kick = makeDefaultRing(0, 9)
    const hat = makeDefaultRing(2, 9)
    const rings = [hat, kick]
    const kickLayout = ringLayoutFor(rings, kick.id)
    const boundary = kickLayout.radius + kickLayout.laneHalf + 4

    expect(nearestRingAtRadius(rings, boundary, kick.id)?.ring.id).toBe(kick.id)
    expect(nearestRingAtRadius(rings, boundary, null)?.ring.id).toBe(hat.id)
  })

  it("returns null well outside every lane", () => {
    const kick = makeDefaultRing(0, 10)
    expect(nearestRingAtRadius([kick], 0)).toBeNull()
    expect(nearestRingAtRadius([kick], 500)).toBeNull()
  })
})
