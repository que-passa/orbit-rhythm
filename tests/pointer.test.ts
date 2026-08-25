import { describe, expect, it } from "vitest"
import { displayedPhase } from "../src/lib/generator"
import { makeDefaultRing } from "../src/lib/generator"
import {
  hitAtDisplayedStep,
  nearestHitOnRing,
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
  it("uses floor indexing aligned to the visual grid", () => {
    const ring = ringWithResolution(16)
    expect(subdivisionStepAt(ring, 0)).toBe(0)
    expect(subdivisionStepAt(ring, 0.04)).toBe(0)
    expect(subdivisionStepAt(ring, 0.0624)).toBe(0)
    expect(subdivisionStepAt(ring, 0.0625)).toBe(1)
    expect(subdivisionStepAt(ring, 0.1)).toBe(1)
  })

  it("stays precise at higher resolutions", () => {
    const ring = ringWithResolution(32)
    expect(subdivisionStepAt(ring, 0.015)).toBe(0)
    expect(subdivisionStepAt(ring, 0.02)).toBe(0)
    expect(subdivisionStepAt(ring, 0.03125)).toBe(1)
    expect(subdivisionStepAt(ring, 0.04)).toBe(1)
  })

  it("maps displayed clicks to the fixed grid when hits are rotated", () => {
    const ring = { ...ringWithResolution(16), rotation: 1 / 16 }
    const hit = manualHit("a", 0, 16)
    expect(subdivisionStepAt(ring, displayedPhase(ring, hit))).toBe(1)
    expect(subdivisionStepAt(ring, 0.0625)).toBe(1)
    expect(subdivisionStepAt(ring, 0.04)).toBe(0)
  })
})

describe("nearestHitOnRing", () => {
  it("selects the hit in the clicked cell, not a neighbor", () => {
    const ring = {
      ...ringWithResolution(16),
      hits: [manualHit("a", 0, 16), manualHit("b", 1, 16)],
    }
    expect(nearestHitOnRing(ring, 0.04)?.id).toBe("a")
    expect(nearestHitOnRing(ring, 0.07)?.id).toBe("b")
  })

  it("finds hits by displayed step when the ring is rotated", () => {
    const ring = {
      ...ringWithResolution(16),
      rotation: 1 / 16,
      hits: [manualHit("a", 0, 16)],
    }
    expect(nearestHitOnRing(ring, displayedPhase(ring, ring.hits[0]!))?.id).toBe("a")
    expect(nearestHitOnRing(ring, 0.04)).toBeNull()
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
