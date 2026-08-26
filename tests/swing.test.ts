import { describe, expect, it } from "vitest"
import {
  applyGlobalRotationDelta,
  applyGlobalSwingDelta,
  displayedPhase,
  makeDefaultRing,
  makeRingFromSound,
  morphDistribution,
  reconcileDensity,
  wrapPhase,
} from "../src/lib/generator"
import { SWING_BEAT_SLIP, SWING_DOWNBEAT_SLIP, swingOffset } from "../src/lib/swing"

const BEATS = 4

describe("swingOffset", () => {
  it("is identity at swing 0", () => {
    expect(swingOffset(0.125, 0, BEATS)).toBe(0)
    expect(swingOffset(0, 0, BEATS)).toBe(0)
    expect(swingOffset(0.25, 0, BEATS)).toBe(0)
  })

  it("moves every beat onset when swing is nonzero, downbeat least", () => {
    const downbeat = swingOffset(0, 0.7, BEATS)
    const beat2 = swingOffset(0.25, 0.7, BEATS)
    const beat3 = swingOffset(0.5, 0.7, BEATS)
    const and = swingOffset(0.125, 0.7, BEATS)
    expect(downbeat).toBeGreaterThan(0)
    expect(beat2).toBeGreaterThan(downbeat)
    expect(beat3).toBeGreaterThan(downbeat)
    expect(and).toBeGreaterThan(beat2)
    expect(downbeat).toBeCloseTo(beat2 * (SWING_DOWNBEAT_SLIP / SWING_BEAT_SLIP), 8)
  })

  it("delays the offbeat 8th monotonically as swing increases", () => {
    const and = 0.125
    const a = swingOffset(and, 0.2, BEATS)
    const b = swingOffset(and, 0.5, BEATS)
    const c = swingOffset(and, 0.8, BEATS)
    expect(a).toBeGreaterThan(0)
    expect(b).toBeGreaterThan(a)
    expect(c).toBeGreaterThan(b)
  })

  it("rushes onsets when swing is negative", () => {
    expect(swingOffset(0.125, -0.5, BEATS)).toBeLessThan(0)
    expect(swingOffset(0.25, -0.5, BEATS)).toBeLessThan(0)
    expect(swingOffset(0, -0.5, BEATS)).toBeLessThan(0)
  })
})

describe("displayedPhase swing", () => {
  it("does not rewrite authored hit.phase", () => {
    const hat = { ...makeDefaultRing(2, 11), swing: 0.6 }
    const before = hat.hits.map((hit) => hit.phase)
    for (const hit of hat.hits) {
      displayedPhase(hat, hit, BEATS)
    }
    expect(hat.hits.map((hit) => hit.phase)).toEqual(before)
    expect(hat.hits.every((hit) => !hit.pinned)).toBe(true)
  })

  it("A→B→A restores swing and displayed phases", () => {
    const rings = [makeDefaultRing(0, 9), makeDefaultRing(2, 9)]
    const atA = applyGlobalSwingDelta(rings, 0)
    const fp = atA.map((ring) => ring.hits.map((hit) => displayedPhase(ring, hit, BEATS)))
    const atB = applyGlobalSwingDelta(atA, 0.4)
    const back = applyGlobalSwingDelta(atB, -0.4)
    expect(back.map((ring) => ring.swing)).toEqual(atA.map((ring) => ring.swing))
    expect(back.map((ring) => ring.hits.map((hit) => displayedPhase(ring, hit, BEATS)))).toEqual(fp)
  })

  it("moves 4-on-the-floor kick without a rigid rotation", () => {
    const kick = { ...makeDefaultRing(0, 13), swing: 0.55 }
    const displayed = kick.hits
      .map((hit) => displayedPhase(kick, hit, BEATS))
      .sort((a, b) => a - b)
    const authored = kick.hits.map((hit) => hit.phase).sort((a, b) => a - b)
    expect(displayed[0]).not.toBeCloseTo(authored[0], 8)
    const authoredGaps = authored.map((phase, index) =>
      wrapPhase(authored[(index + 1) % authored.length] - phase),
    )
    const displayedGaps = displayed.map((phase, index) =>
      wrapPhase(displayed[(index + 1) % displayed.length] - phase),
    )
    expect(displayedGaps.some((gap, index) => Math.abs(gap - authoredGaps[index]) > 1e-6)).toBe(true)
  })

  it("hat offbeats move farther than the kick downbeat", () => {
    const kick = { ...makeDefaultRing(0, 13), swing: 0.55 }
    const hat = { ...makeDefaultRing(2, 13), swing: 0.55 }
    const kickDownbeat = kick.hits.find(
      (hit) => Math.round(hit.phase * kick.resolution) % kick.resolution === 0,
    )
    const offbeat = hat.hits.find((hit) => {
      const step = Math.round(hit.phase * hat.resolution) % hat.resolution
      return step % 4 === 2
    })
    expect(kickDownbeat).toBeDefined()
    expect(offbeat).toBeDefined()
    const kickSlip = wrapPhase(
      displayedPhase(kick, kickDownbeat!, BEATS) - kickDownbeat!.phase,
    )
    const hatSlip = wrapPhase(displayedPhase(hat, offbeat!, BEATS) - offbeat!.phase)
    expect(kickSlip).toBeGreaterThan(0)
    expect(hatSlip).toBeGreaterThan(kickSlip)
  })

  it("applies swing to continuous (snap-off) phase", () => {
    const ring = {
      ...makeDefaultRing(2, 17),
      snap: false,
      swing: 0.4,
      hits: [
        {
          ...makeDefaultRing(2, 17).hits[0],
          phase: 0.125,
          pinned: false,
        },
      ],
    }
    expect(displayedPhase(ring, ring.hits[0], BEATS)).toBeGreaterThan(0.125)
  })

  it("Rotate spins the already-swung pattern instead of re-warping against the grid", () => {
    const hat = morphDistribution(
      { ...makeRingFromSound("hat", 2, 11), distribution: 1, swing: 0.65 },
      11,
    )
    const delta = 0.18
    const [rotated] = applyGlobalRotationDelta([hat], delta)
    for (const hit of hat.hits) {
      const before = displayedPhase(hat, hit, BEATS)
      const after = displayedPhase(rotated, hit, BEATS)
      expect(after).toBeCloseTo(wrapPhase(before + delta), 10)
    }
  })

  it("does not pin hits and leaves density morphs in unswung space", () => {
    const swung = { ...makeDefaultRing(0, 19), swing: 0.5 }
    const denser = reconcileDensity({ ...swung, density: swung.density + 1 }, 19)
    expect(denser.hits.every((hit) => !hit.pinned)).toBe(true)
    expect(swung.hits.every((hit) => denser.hits.some((candidate) => candidate.id === hit.id))).toBe(
      true,
    )
  })
})
