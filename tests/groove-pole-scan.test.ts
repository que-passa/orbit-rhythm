import { describe, expect, it } from "vitest"
import { makeRingFromSound, morphDistribution, reconcileDensity } from "../src/lib/generator"
import { type MeterFrame } from "../src/lib/meter"
import { sameIntervalNecklace } from "../src/lib/rhythm-metrics"
import type { SoundKind } from "../src/lib/types"

function hitSteps(ring: { hits: { phase: number }[]; resolution: number }): number[] {
  return ring.hits
    .map((hit) => Math.round(hit.phase * ring.resolution) % ring.resolution)
    .sort((a, b) => a - b)
}

function polesAt(sound: SoundKind, density: number, frame: MeterFrame, seed: number) {
  const base = makeRingFromSound(sound, 0, seed, frame)
  const emptied = {
    ...base,
    density,
    hits: [],
    latentHits: [],
    distribution: 0,
  }
  const filled = reconcileDensity(emptied, seed, frame)
  const cleared = {
    ...filled,
    latentHits: [],
    hits: filled.hits.map((hit) => ({ ...hit, grooveResidual: 0, pinned: false })),
  }
  const cluster = morphDistribution({ ...cleared, distribution: 0 }, seed, frame)
  const away = morphDistribution({ ...cleared, distribution: 1 }, seed, frame)
  return {
    n: cleared.resolution,
    k: cleared.hits.length,
    cluster: hitSteps(cluster),
    away: hitSteps(away),
  }
}

const DEFAULT_16: MeterFrame = { beatsPerBar: 4, subdivision: 4, triplet: false, bars: 1 }
const sounds: SoundKind[] = ["kick", "snare", "hat", "clap", "tom", "rim"]
const frames: Array<{ name: string; frame: MeterFrame }> = [
  { name: "4/4 16th", frame: { beatsPerBar: 4, subdivision: 4, triplet: false, bars: 1 } },
  { name: "4/4 8th", frame: { beatsPerBar: 4, subdivision: 2, triplet: false, bars: 1 } },
  { name: "4/4 32nd", frame: { beatsPerBar: 4, subdivision: 8, triplet: false, bars: 1 } },
  { name: "3/4 16th", frame: { beatsPerBar: 3, subdivision: 4, triplet: false, bars: 1 } },
  { name: "4/4 16th 2 bars", frame: { beatsPerBar: 4, subdivision: 4, triplet: false, bars: 2 } },
  { name: "4/4 triplet 8th", frame: { beatsPerBar: 4, subdivision: 2, triplet: true, bars: 1 } },
]

describe("Groove away pole is not a rotation of the role skeleton", () => {
  it("changes interval necklaces whenever a different k-set exists", () => {
    const failures: string[] = []
    for (const sound of sounds) {
      for (const { name, frame } of frames) {
        const probe = makeRingFromSound(sound, 0, 99, frame)
        const densities = new Set([
          1,
          2,
          probe.density,
          Math.max(1, Math.round(probe.density / 2)),
          Math.min(probe.resolution, probe.density + 2),
          Math.min(probe.resolution, Math.max(1, Math.round(probe.resolution / 2))),
        ])
        for (const density of densities) {
          const { n, k, cluster, away } = polesAt(sound, density, frame, 99)
          const label = `${sound} dens=${density} ${name} n=${n} k=${k} cluster=[${cluster}] away=[${away}]`
          if (k === 0 || k >= n) {
            expect(away, label).toEqual(cluster)
            continue
          }
          if (cluster.join(",") === away.join(",")) {
            failures.push(`silent ${label}`)
            continue
          }
          if (k >= 2 && k <= n - 2 && sameIntervalNecklace(cluster, away, n)) {
            failures.push(`necklace-rotation ${label}`)
          }
        }
      }
    }
    expect(failures).toEqual([])
  })

  it("hat density 4 on 16ths is not a rotation of the four ands", () => {
    const { cluster, away, n } = polesAt("hat", 4, DEFAULT_16, 17)
    expect(cluster).toEqual([2, 6, 10, 14])
    expect(sameIntervalNecklace(cluster, away, n)).toBe(false)
  })

  it("kick every-other 32nd still changes shape (not a silent 8th lattice)", () => {
    const frame: MeterFrame = { beatsPerBar: 4, subdivision: 8, triplet: false, bars: 1 }
    const { cluster, away, n, k } = polesAt("kick", 16, frame, 41)
    expect(k).toBe(16)
    expect(n).toBe(32)
    expect(cluster.join(",")).not.toEqual(away.join(","))
    expect(sameIntervalNecklace(cluster, away, n)).toBe(false)
  })
})
