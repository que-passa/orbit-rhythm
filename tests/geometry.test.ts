import { describe, expect, it } from "vitest"
import { makeDefaultRing } from "../src/lib/generator"
import {
  adjacentRingSelection,
  layoutIndexByRingId,
  markerCoordinates,
  playheadOriginDegrees,
  ringLayout,
  ringLayoutFor,
  ringPaintOrder,
  stepCellPhases,
  stepIndexAtPhase,
} from "../src/lib/geometry"

describe("visual origin (12 o'clock)", () => {
  it("places phase 0 at top center", () => {
    const { x, y } = markerCoordinates(0, 100)
    expect(x).toBeCloseTo(300, 8)
    expect(y).toBeCloseTo(200, 8)
  })

  it("advances clockwise: a quarter cycle is 3 o'clock", () => {
    const { x, y } = markerCoordinates(0.25, 100)
    expect(x).toBeCloseTo(400, 8)
    expect(y).toBeCloseTo(300, 8)
  })

  it("centers step 0 on 12 o'clock", () => {
    const { start, end } = stepCellPhases(0, 16)
    expect(start).toBeCloseTo(-1 / 32, 10)
    expect(end).toBeCloseTo(1 / 32, 10)
    expect(stepIndexAtPhase(0, 16)).toBe(0)
    expect(stepIndexAtPhase(0.97, 16)).toBe(0)
    expect(stepIndexAtPhase(1 / 16, 16)).toBe(1)
  })

  it("starts the hub conic at the leading edge of the centered first cell", () => {
    expect(playheadOriginDegrees(16)).toBeCloseTo(-11.25, 8)
  })
})

describe("ring layout (D7 denser-outward)", () => {
  it("puts kick inner and hat outer regardless of add-order", () => {
    const kick = makeDefaultRing(0, 1)
    const snare = makeDefaultRing(1, 1)
    const hat = makeDefaultRing(2, 1)
    const rings = [hat, kick, snare]
    const layout = layoutIndexByRingId(rings)

    expect(layout.get(kick.id)).toBe(0)
    expect(layout.get(snare.id)).toBe(1)
    expect(layout.get(hat.id)).toBe(2)

    expect(ringPaintOrder(rings).map((item) => item.ring.sound)).toEqual([
      "kick",
      "snare",
      "hat",
    ])

    const kickR = ringLayoutFor(rings, kick.id).radius
    const snareR = ringLayoutFor(rings, snare.id).radius
    const hatR = ringLayoutFor(rings, hat.id).radius
    expect(hatR).toBeGreaterThan(snareR)
    expect(snareR).toBeGreaterThan(kickR)
  })

  it("keeps clap outside snare and tom inside snare", () => {
    const kick = makeDefaultRing(0, 2)
    const snare = makeDefaultRing(1, 2)
    const clap = makeDefaultRing(3, 2)
    const tom = makeDefaultRing(4, 2)
    const rings = [clap, tom, snare, kick]
    const layout = layoutIndexByRingId(rings)

    expect(layout.get(kick.id)).toBe(0)
    expect(layout.get(tom.id)).toBe(1)
    expect(layout.get(snare.id)).toBe(2)
    expect(layout.get(clap.id)).toBe(3)
  })

  it("does not take selection as an input — same rings yield the same radii", () => {
    const kick = makeDefaultRing(0, 3)
    const hat = makeDefaultRing(2, 3)
    const rings = [hat, kick]
    const first = ringLayoutFor(rings, kick.id)
    const second = ringLayoutFor(rings, kick.id)
    expect(first).toEqual(second)
    expect(first).toEqual(ringLayout(2, 0))
    expect(ringLayoutFor(rings, hat.id)).toEqual(ringLayout(2, 1))
  })

  it("only changes lane thickness when ring count changes", () => {
    const kick = makeDefaultRing(0, 4)
    const snare = makeDefaultRing(1, 4)
    const hat = makeDefaultRing(2, 4)
    const two = ringLayoutFor([kick, snare], kick.id)
    const three = ringLayoutFor([kick, snare, hat], kick.id)
    expect(three.laneHalf).toBeLessThan(two.laneHalf)
    expect(ringLayoutFor([kick, snare], kick.id).radius).toBe(two.radius)
  })
})

describe("adjacent ring selection (All ↔ inner → outer)", () => {
  it("enters the innermost ring from All on +1 and the outermost on −1", () => {
    const kick = makeDefaultRing(0, 5)
    const snare = makeDefaultRing(1, 5)
    const hat = makeDefaultRing(2, 5)
    const rings = [hat, kick, snare]
    expect(adjacentRingSelection(rings, null, 1)).toBe(kick.id)
    expect(adjacentRingSelection(rings, null, -1)).toBe(hat.id)
  })

  it("returns to All from the innermost on −1 and from the outermost on +1", () => {
    const kick = makeDefaultRing(0, 6)
    const snare = makeDefaultRing(1, 6)
    const hat = makeDefaultRing(2, 6)
    const rings = [kick, snare, hat]
    expect(adjacentRingSelection(rings, kick.id, -1)).toBeNull()
    expect(adjacentRingSelection(rings, hat.id, 1)).toBeNull()
    expect(adjacentRingSelection(rings, snare.id, 1)).toBe(hat.id)
    expect(adjacentRingSelection(rings, snare.id, -1)).toBe(kick.id)
  })
})
