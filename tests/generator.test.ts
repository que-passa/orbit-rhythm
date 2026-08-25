import { describe, expect, it } from "vitest"
import {
  addManualHit,
  applyGlobalDistribution,
  applyGlobalIntensity,
  applyGlobalRotationDelta,
  applyGlobalVariationAmount,
  applyMeterFrameToRings,
  applyVariation,
  changeResolution,
  euclideanOnsets,
  isDensityOverConstrained,
  makeDefaultRing,
  morphDistribution,
  mutateAllRings,
  mutateRing,
  reconcileDensity,
  sanitizeSelection,
  setRingBeatsPerBar,
  setRingSubdivision,
  snapPhase,
  undoMutate,
  undoMutateAll,
  canUndoMutateAll,
} from "../src/lib/generator"
import { DEFAULT_METER_FRAME, effectiveResolution, type MeterFrame } from "../src/lib/meter"

function hitFingerprint(hits: { id: string; phase: number; velocity: number; chance: number }[]) {
  return [...hits]
    .map((hit) => ({
      id: hit.id,
      phase: hit.phase,
      velocity: hit.velocity,
      chance: hit.chance,
    }))
    .sort((a, b) => a.id.localeCompare(b.id))
}

describe("generator preservation", () => {
  it("adds only the required number of hits when density increases", () => {
    const ring = makeDefaultRing(0, 123)
    const beforeIds = new Set(ring.hits.map((hit) => hit.id))
    const denser = reconcileDensity({ ...ring, density: ring.density + 1 }, 123)
    expect(denser.hits).toHaveLength(ring.hits.length + 1)
    expect(ring.hits.every((hit) => denser.hits.some((candidate) => candidate.id === hit.id))).toBe(true)
    expect(denser.hits.filter((hit) => !beforeIds.has(hit.id))).toHaveLength(1)
  })

  it("does not delete pinned hits when requested density is too low", () => {
    const ring = makeDefaultRing(0, 123)
    const pinned = ring.hits.map((hit) => ({ ...hit, pinned: true }))
    const reduced = reconcileDensity({ ...ring, hits: pinned, density: 1 }, 123)
    expect(reduced.hits).toHaveLength(pinned.length)
    expect(reduced.hits.every((hit) => hit.pinned)).toBe(true)
    expect(isDensityOverConstrained(reduced)).toBe(true)
  })

  it("parks unpinned hits in latentHits and restores them on density increase", () => {
    const ring = makeDefaultRing(0, 123)
    const start = hitFingerprint(ring.hits)
    const sparse = reconcileDensity({ ...ring, density: 1 }, 123)
    expect(sparse.hits).toHaveLength(1)
    expect(sparse.latentHits.length).toBe(ring.hits.length - 1)
    const restored = reconcileDensity({ ...sparse, density: ring.density }, 123)
    expect(hitFingerprint(restored.hits)).toEqual(start)
    expect(restored.latentHits).toHaveLength(0)
  })

  it("preserves fill fraction and snaps phases across resolution changes", () => {
    const ring = makeDefaultRing(0, 123)
    const changed = changeResolution(ring, 12, 123)
    expect(changed.density).toBe(Math.round((ring.density * 12) / ring.resolution))
    expect(changed.busyAnchor).toBe(Math.round((ring.busyAnchor * 12) / ring.resolution))
    expect(changed.hits).toHaveLength(changed.density)
    for (const hit of changed.hits) {
      expect(hit.phase).toBeCloseTo(snapPhase(hit.phase, 12), 8)
    }
  })

  it("avoids stacking hits on the same step after resolution changes", () => {
    const ring = makeDefaultRing(0, 123)
    const crowded = {
      ...ring,
      resolution: 16,
      snap: true,
      hits: [
        { ...ring.hits[0], id: "a", phase: 0, pinned: true },
        { ...ring.hits[0], id: "b", phase: 0.02, pinned: true },
        { ...ring.hits[0], id: "c", phase: 0.5, pinned: false },
      ],
      latentHits: [],
    }
    const changed = changeResolution(crowded, 8)
    const steps = changed.hits.map((hit) => Math.round(hit.phase * 8) % 8)
    expect(new Set(steps).size).toBe(steps.length)
  })

  it("keeps continuous phases when snap is off during resolution edits", () => {
    const ring = makeDefaultRing(0, 123)
    const free = {
      ...ring,
      snap: false,
      hits: [{ ...ring.hits[0], phase: 0.333, pinned: true }],
      density: 1,
      latentHits: [],
    }
    const changed = changeResolution(free, 12)
    expect(changed.hits[0].phase).toBeCloseTo(0.333, 8)
    expect(changed.hits).toHaveLength(1)
  })

  it("preserves hit ids under Groove and moves phases along the continuum", () => {
    const ring = makeDefaultRing(0, 123)
    const morphed = morphDistribution({ ...ring, distribution: 0.2 }, 123)
    expect(morphed.hits.map((hit) => hit.id)).toEqual(ring.hits.map((hit) => hit.id))
    expect(morphed.distribution).toBe(0.2)
  })

  it("selects newly added manual hits and rejects duplicate snapped steps", () => {
    const ring = makeDefaultRing(0, 123)
    const first = addManualHit(ring, 0.125)
    expect(first.hit).not.toBeNull()
    const second = addManualHit(first.ring, 0.125)
    expect(second.hit?.id).toBe(first.hit?.id)
    expect(second.ring.hits).toHaveLength(first.ring.hits.length)
  })

  it("sanitizes stale hit selection after removals", () => {
    const ring = makeDefaultRing(0, 123)
    const selection = sanitizeSelection([ring], ring.id, "missing-hit")
    expect(selection.selectedRingId).toBe(ring.id)
    expect(selection.selectedHitId).toBeNull()
  })

  it("keeps null ring selection as object-level nav", () => {
    const ring = makeDefaultRing(0, 123)
    expect(sanitizeSelection([ring], null, "any")).toEqual({
      selectedRingId: null,
      selectedHitId: null,
    })
  })

  it("clears selection when the selected ring is gone", () => {
    const ring = makeDefaultRing(0, 123)
    expect(sanitizeSelection([ring], "missing-ring", "hit-1")).toEqual({
      selectedRingId: null,
      selectedHitId: null,
    })
  })
})

describe("global macros", () => {
  it("Busy preserves pins and relative roles when sparsifying", () => {
    const kick = makeDefaultRing(0, 123)
    const hat = makeDefaultRing(2, 123)
    const pinnedHat = {
      ...hat,
      hits: hat.hits.map((hit, index) => (index === 0 ? { ...hit, pinned: true } : hit)),
    }
    const next = applyGlobalIntensity([kick, pinnedHat], 0.35, 123)
    expect(next[0].density).toBeLessThanOrEqual(next[1].density)
    const pinnedId = pinnedHat.hits[0].id
    expect(next[1].hits.some((hit) => hit.id === pinnedId && hit.pinned)).toBe(true)
  })

  it("Busy min→max round-trip restores densities, phases, ids, and velocities", () => {
    const rings = [makeDefaultRing(0, 42), makeDefaultRing(1, 42)]
    const start = rings.map((ring) => hitFingerprint(ring.hits))
    const sparse = applyGlobalIntensity(rings, 0.05, 42)
    const restored = applyGlobalIntensity(sparse, 1, 42)
    expect(restored.map((ring) => ring.density)).toEqual(rings.map((ring) => ring.density))
    expect(restored.map((ring) => hitFingerprint(ring.hits))).toEqual(start)
    expect(restored.every((ring) => ring.latentHits.length === 0)).toBe(true)
  })

  it("Busy round-trip preserves Mutate phases on restored hits", () => {
    const rings = [makeDefaultRing(0, 42), makeDefaultRing(1, 42)].map((ring) => ({
      ...ring,
      variation: 0.8,
    }))
    const mutated = rings.map((ring, index) =>
      applyVariation({ ...ring, mutationNonce: 1 }, 42 + 7919 + index * 101),
    )
    const mutatedFp = mutated.map((ring) => hitFingerprint(ring.hits))
    const restored = applyGlobalIntensity(applyGlobalIntensity(mutated, 0.05, 42), 1, 42)
    expect(restored.map((ring) => hitFingerprint(ring.hits))).toEqual(mutatedFp)
  })

  it("Busy round-trip preserves Groove morph phases", () => {
    const rings = [makeDefaultRing(0, 50), makeDefaultRing(1, 50)]
    const grooved = applyGlobalDistribution(rings, 0.3, 50)
    const groovedFp = grooved.map((ring) => hitFingerprint(ring.hits))
    const restored = applyGlobalIntensity(applyGlobalIntensity(grooved, 0.05, 50), 1, 50)
    expect(restored.map((ring) => hitFingerprint(ring.hits))).toEqual(groovedFp)
  })

  it("Groove A→B→A restores the pattern at A", () => {
    const rings = [makeDefaultRing(0, 50), makeDefaultRing(1, 50)]
    const atA = applyGlobalDistribution(rings, 0.9, 50)
    const fp = atA.map((ring) => hitFingerprint(ring.hits))
    const atB = applyGlobalDistribution(atA, 0.15, 50)
    const back = applyGlobalDistribution(atB, 0.9, 50)
    expect(back.map((ring) => hitFingerprint(ring.hits))).toEqual(fp)
    expect(atB[0].distribution).toBe(0.15)
  })

  it("Groove A→B→A preserves Mutate residuals", () => {
    const base = makeDefaultRing(0, 77)
    const mutated = applyVariation({ ...base, variation: 0.85, mutationNonce: 1 }, 9001)
    const atA = applyGlobalDistribution([mutated], 0.7, 77)[0]
    const fp = hitFingerprint(atA.hits)
    const atB = applyGlobalDistribution([atA], 0.2, 77)[0]
    const back = applyGlobalDistribution([atB], 0.7, 77)[0]
    expect(hitFingerprint(back.hits)).toEqual(fp)
  })

  it("Rotate A→B→A restores ring rotations without rewriting hits", () => {
    const rings = [
      { ...makeDefaultRing(0, 9), rotation: 0.1 },
      { ...makeDefaultRing(1, 9), rotation: 0.25 },
    ]
    const startHits = rings.map((ring) => hitFingerprint(ring.hits))
    const mid = applyGlobalRotationDelta(rings, 0.2)
    const back = applyGlobalRotationDelta(mid, -0.2)
    expect(back[0].rotation).toBeCloseTo(0.1, 10)
    expect(back[1].rotation).toBeCloseTo(0.25, 10)
    expect(back.map((ring) => hitFingerprint(ring.hits))).toEqual(startHits)
  })

  it("Vary only writes amount and does not change the pattern", () => {
    const rings = [makeDefaultRing(0, 12), makeDefaultRing(1, 12)]
    const start = rings.map((ring) => hitFingerprint(ring.hits))
    const next = applyGlobalVariationAmount(rings, 0.55)
    expect(next.every((ring) => ring.variation === 0.55)).toBe(true)
    expect(next.map((ring) => hitFingerprint(ring.hits))).toEqual(start)
  })

  it("applies distribution to all rings without dropping hit ids", () => {
    const rings = [makeDefaultRing(0, 50), makeDefaultRing(1, 50)]
    const ids = rings.map((ring) => ring.hits.map((hit) => hit.id))
    const next = applyGlobalDistribution(rings, 0.4, 50)
    expect(next.every((ring) => ring.distribution === 0.4)).toBe(true)
    expect(next.map((ring) => ring.hits.map((hit) => hit.id))).toEqual(ids)
  })

  it("rotates all rings by the same continuous phase delta without rewriting hit phases", () => {
    const rings = [
      { ...makeDefaultRing(0, 9), rotation: 0 },
      { ...makeDefaultRing(1, 9), rotation: 0.25 },
    ]
    const phasesBefore = rings.map((ring) => ring.hits.map((hit) => hit.phase))
    const next = applyGlobalRotationDelta(rings, 0.125)
    expect(next[0].rotation).toBeCloseTo(0.125, 8)
    expect(next[1].rotation).toBeCloseTo(0.375, 8)
    expect(next.map((ring) => ring.hits.map((hit) => hit.phase))).toEqual(phasesBefore)
  })

  it("applies sub-step rotation deltas with no dead zone", () => {
    const rings = [{ ...makeDefaultRing(0, 3), resolution: 16, rotation: 0 }]
    const next = applyGlobalRotationDelta(rings, 0.01)
    expect(next[0].rotation).toBeCloseTo(0.01, 8)
    expect(next[0].rotation).not.toBe(0)
  })

  it("mutates all rings with variation while leaving pinned hits in place", () => {
    const base = makeDefaultRing(0, 77)
    const ring = {
      ...base,
      variation: 0.8,
      hits: base.hits.map((hit, index) => (index === 0 ? { ...hit, pinned: true, phase: 0 } : hit)),
    }
    const pinnedPhase = ring.hits[0].phase
    const [mutated] = mutateAllRings([ring], 77)
    expect(mutated.hits[0].phase).toBe(pinnedPhase)
    expect(mutated.mutationNonce).toBe(ring.mutationNonce + 1)
    expect(mutated.mutateSnapshot).not.toBeNull()
  })

  it("Undo restores the pre-Mutate pattern", () => {
    const ring = { ...makeDefaultRing(0, 42), variation: 0.9 }
    const start = hitFingerprint(ring.hits)
    const mutated = mutateRing(ring, 4242)
    expect(hitFingerprint(mutated.hits)).not.toEqual(start)
    const restored = undoMutate(mutated)
    expect(hitFingerprint(restored.hits)).toEqual(start)
    expect(restored.mutateSnapshot).toBeNull()
    expect(restored.mutationNonce).toBe(ring.mutationNonce)
  })

  it("Reset after multiple Mutates restores the original anchor", () => {
    const ring = { ...makeDefaultRing(0, 42), variation: 0.9 }
    const start = hitFingerprint(ring.hits)
    const once = mutateRing(ring, 4242)
    const twice = mutateRing(once, 4242)
    expect(hitFingerprint(twice.hits)).not.toEqual(start)
    expect(twice.mutateSnapshot).not.toBeNull()
    expect(twice.mutationNonce).toBe(ring.mutationNonce + 2)
    const restored = undoMutate(twice)
    expect(hitFingerprint(restored.hits)).toEqual(start)
    expect(restored.mutateSnapshot).toBeNull()
    expect(restored.mutationNonce).toBe(ring.mutationNonce)
  })

  it("Undo all restores every ring after Mutate all", () => {
    const rings = [makeDefaultRing(0, 11), makeDefaultRing(1, 11)].map((ring) => ({
      ...ring,
      variation: 0.75,
    }))
    const start = rings.map((ring) => hitFingerprint(ring.hits))
    const mutated = mutateAllRings(rings, 11)
    const restored = undoMutateAll(mutated)
    expect(restored.map((ring) => hitFingerprint(ring.hits))).toEqual(start)
    expect(canUndoMutateAll(restored)).toBe(false)
  })

  it("never empties rings when Busy is dragged to minimum", () => {
    const rings = [makeDefaultRing(0, 11), makeDefaultRing(1, 11)]
    const next = applyGlobalIntensity(rings, 0.05, 11)
    expect(next.every((ring) => ring.density >= 1 && ring.hits.length >= 1)).toBe(true)
  })

  it("euclidean onsets are deterministic and length k", () => {
    expect(euclideanOnsets(3, 8)).toHaveLength(3)
    expect(euclideanOnsets(3, 8)).toEqual(euclideanOnsets(3, 8))
    expect(new Set(euclideanOnsets(5, 16)).size).toBe(5)
  })
})

describe("meter frame inheritance", () => {
  const fourFourSixteenth: MeterFrame = DEFAULT_METER_FRAME

  it("defaults to 1 bar of 4/4 in 16ths (16 steps) for inheriting rings", () => {
    const kick = makeDefaultRing(0, 99, fourFourSixteenth)
    expect(kick.beatsPerBar).toBeNull()
    expect(kick.subdivision).toBeNull()
    expect(kick.resolution).toBe(16)
    expect(effectiveResolution(kick, fourFourSixteenth)).toBe(16)
  })

  it("Tom profile locks 3/4 while inheriting subdivision (12 steps in 1 bar)", () => {
    const tom = makeDefaultRing(4, 99, fourFourSixteenth)
    expect(tom.beatsPerBar).toBe(3)
    expect(tom.subdivision).toBeNull()
    expect(tom.resolution).toBe(12)
  })

  it("global bars change rescales grids and preserves fill fraction", () => {
    const kick = makeDefaultRing(0, 7, fourFourSixteenth)
    const tom = makeDefaultRing(4, 7, fourFourSixteenth)
    const twoBars: MeterFrame = { ...fourFourSixteenth, bars: 2 }
    const [nextKick, nextTom] = applyMeterFrameToRings([kick, tom], twoBars, 7)
    expect(nextKick.resolution).toBe(32)
    expect(nextTom.resolution).toBe(24)
    expect(nextTom.beatsPerBar).toBe(3)
    expect(nextKick.density).toBe(kick.density * 2)
    expect(nextKick.busyAnchor).toBe(kick.busyAnchor * 2)
    expect(nextTom.density).toBe(tom.density * 2)
    expect(nextKick.hits).toHaveLength(nextKick.density)
  })

  it("global meter change skips rings with a meter override", () => {
    const kick = makeDefaultRing(0, 3, fourFourSixteenth)
    const locked = setRingBeatsPerBar(kick, 3, fourFourSixteenth, 3)
    expect(locked.resolution).toBe(12)
    expect(locked.density).toBe(3)
    const fiveFour: MeterFrame = { ...fourFourSixteenth, beatsPerBar: 5 }
    const [following] = applyMeterFrameToRings([kick], fiveFour, 3)
    const [stillLocked] = applyMeterFrameToRings([locked], fiveFour, 3)
    expect(following.resolution).toBe(20)
    expect(stillLocked.resolution).toBe(12)
    expect(stillLocked.beatsPerBar).toBe(3)
  })

  it("clearing an override snaps the ring back to the current global frame", () => {
    const frame: MeterFrame = { beatsPerBar: 4, subdivision: 8, triplet: false, bars: 1 }
    let ring = makeDefaultRing(0, 5, fourFourSixteenth)
    ring = setRingSubdivision(ring, 2, frame, 5)
    expect(ring.resolution).toBe(8)
    expect(ring.density).toBe(2)
    ring = setRingSubdivision(ring, null, frame, 5)
    expect(ring.subdivision).toBeNull()
    expect(ring.resolution).toBe(32)
    expect(ring.density).toBe(8)
  })

  it("global subdivision change leaves a subdivision override untouched", () => {
    const ring = setRingSubdivision(makeDefaultRing(0, 1, fourFourSixteenth), 8, fourFourSixteenth, 1)
    expect(ring.resolution).toBe(32)
    expect(ring.density).toBe(8)
    const eighths: MeterFrame = { ...fourFourSixteenth, subdivision: 2 }
    const [next] = applyMeterFrameToRings([ring], eighths, 1)
    expect(next.subdivision).toBe(8)
    expect(next.resolution).toBe(32)
    expect(next.density).toBe(8)
  })
})
