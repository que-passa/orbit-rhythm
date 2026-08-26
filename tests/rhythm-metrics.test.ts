import { getPattern } from "euclidean-rhythms"
import { describe, expect, it } from "vitest"
import { euclideanOnsets } from "../src/lib/generator"
import { evenness, interOnsetIntervals, intervalNecklaceKey, sameIntervalNecklace, syncopationScore } from "../src/lib/rhythm-metrics"

/** Current generator cluster pole: nearest steps to the downbeat. */
function clusteredToDownbeat(k: number, n: number): number[] {
  const ranked = Array.from({ length: n }, (_, step) => step).sort((a, b) => {
    const da = Math.min(a, n - a)
    const db = Math.min(b, n - b)
    return da - db || a - b
  })
  return ranked.slice(0, Math.min(k, n)).sort((a, b) => a - b)
}

function intervalNecklace(onsets: number[], steps: number): string {
  return intervalNecklaceKey(onsets, steps)
}

describe("evenness", () => {
  it("scores Euclidean E(k,n) at least as even as clustered-to-downbeat", () => {
    const pairs: Array<[number, number]> = [
      [3, 8],
      [4, 16],
      [5, 16],
      [5, 8],
      [7, 12],
      [3, 16],
    ]
    for (const [k, n] of pairs) {
      const even = evenness(euclideanOnsets(k, n), n)
      const clustered = evenness(clusteredToDownbeat(k, n), n)
      expect(even).toBeGreaterThanOrEqual(clustered)
    }
  })

  it("gives a regular 4-on-the-floor a perfect evenness score", () => {
    expect(evenness([0, 4, 8, 12], 16)).toBeCloseTo(1, 10)
    expect(evenness(euclideanOnsets(4, 16), 16)).toBeCloseTo(1, 10)
  })

  it("scores a single onset as fully even", () => {
    expect(evenness([0], 16)).toBe(1)
    expect(evenness([], 16)).toBe(1)
  })
})

describe("interOnsetIntervals", () => {
  it("returns wrapping gaps for tresillo-like E(3,8)", () => {
    const gaps = interOnsetIntervals(euclideanOnsets(3, 8), 8)
    expect(gaps.reduce((a, b) => a + b, 0)).toBe(8)
    expect(gaps.sort((a, b) => a - b)).toEqual([2, 3, 3])
  })
})

describe("interval necklace identity", () => {
  it("treats snare backbeats and on-beats as the same necklace", () => {
    expect(sameIntervalNecklace([4, 12], [0, 8], 16)).toBe(true)
    expect(intervalNecklaceKey([4, 12], 16)).toBe(intervalNecklaceKey([8, 0], 16))
  })

  it("treats a pinched snare pair as a different necklace", () => {
    expect(sameIntervalNecklace([4, 12], [4, 10], 16)).toBe(false)
    expect(interOnsetIntervals([4, 10], 16).sort((a, b) => a - b)).toEqual([6, 10])
  })
})

function onsetsFromBinary(pattern: number[]): number[] {
  return pattern.flatMap((bit, step) => (bit ? [step] : []))
}

describe("euclidean necklace oracle", () => {
  /**
   * Published Bjorklund / Toussaint necklaces (onset steps at rotation 0).
   * Compared as interval necklaces so Bresenham vs Bjorklund rotation is allowed.
   * Toussaint, Bridges 2005; Bjorklund pulse-spacing.
   */
  const published: Array<{ k: number; n: number; onsets: number[] }> = [
    { k: 3, n: 8, onsets: [0, 3, 6] },
    { k: 5, n: 8, onsets: [0, 2, 3, 5, 6] },
    { k: 4, n: 16, onsets: [0, 4, 8, 12] },
    { k: 5, n: 16, onsets: [0, 3, 6, 10, 13] },
  ]

  it("matches published E(k,n) necklaces up to rotation", () => {
    for (const { k, n, onsets } of published) {
      expect(intervalNecklace(euclideanOnsets(k, n), n)).toBe(intervalNecklace(onsets, n))
    }
  })

  it("matches euclidean-rhythms (test-only) as a necklace, not the live generator", () => {
    const pairs: Array<[number, number]> = [
      [3, 8],
      [5, 8],
      [4, 16],
      [5, 16],
      [7, 12],
      [3, 4],
    ]
    for (const [k, n] of pairs) {
      const ours = euclideanOnsets(k, n)
      const theirs = onsetsFromBinary(getPattern(k, n))
      expect(ours).toHaveLength(k)
      expect(theirs).toHaveLength(k)
      expect(intervalNecklace(ours, n)).toBe(intervalNecklace(theirs, n))
    }
  })
})

describe("syncopationScore (LHL 1984)", () => {
  const fourFour16 = { beatsPerBar: 4, stepsPerBeat: 4 }

  it("scores 4-on-the-floor as unsyncopated", () => {
    expect(syncopationScore([0, 4, 8, 12], 16, fourFour16)).toBe(0)
  })

  it("scores an offbeat before a stronger rest as syncopated", () => {
    const offbeat = syncopationScore([2], 16, fourFour16)
    const downbeat = syncopationScore([0], 16, fourFour16)
    expect(offbeat).toBeGreaterThan(downbeat)
    expect(offbeat).toBeGreaterThan(0)
  })

  it("is deterministic for the same onsets", () => {
    const a = syncopationScore([0, 3, 6, 10], 16, fourFour16)
    const b = syncopationScore([10, 0, 6, 3], 16, fourFour16)
    expect(a).toBe(b)
  })
})
