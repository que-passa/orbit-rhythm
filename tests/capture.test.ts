import { Midi } from "@tonejs/midi"
import { describe, expect, it } from "vitest"
import { captureCycle, GM_DRUM_NOTES } from "../src/lib/capture"
import { makeDefaultRing } from "../src/lib/generator"
import { encodeMidi } from "../src/lib/midi-export"
import { DEFAULT_METER_FRAME } from "../src/lib/meter"
import { macrosFromRings } from "../src/lib/generator"
import type { ProjectState } from "../src/lib/types"

function projectFromRings(
  rings: ReturnType<typeof makeDefaultRing>[],
  extras: Partial<ProjectState> = {},
): ProjectState {
  const frame = DEFAULT_METER_FRAME
  return {
    bpm: 120,
    beatsPerBar: frame.beatsPerBar,
    subdivision: frame.subdivision,
    triplet: frame.triplet,
    bars: frame.bars,
    probabilityMode: "seeded",
    seed: 4242,
    kitId: "orbit-synth",
    rings,
    macros: macrosFromRings(rings),
    selectedRingId: null,
    selectedHitId: null,
    ...extras,
  }
}

describe("captureCycle", () => {
  it("captures a seeded 4/4 kick/snare cycle with GM notes", () => {
    const state = projectFromRings([makeDefaultRing(0, 11), makeDefaultRing(1, 11)])
    const cycle = captureCycle(state)
    expect(cycle.hits.some((hit) => hit.midiNote === GM_DRUM_NOTES.kick && hit.phase === 0)).toBe(
      true,
    )
    const snares = cycle.hits.filter((hit) => hit.midiNote === GM_DRUM_NOTES.snare)
    expect(snares.map((hit) => hit.phase).sort((a, b) => a - b)).toEqual([0.25, 0.75])
  })

  it("is deterministic in seeded mode", () => {
    const kick = makeDefaultRing(0, 21)
    const withChance = {
      ...kick,
      hits: kick.hits.map((hit, index) => (index === 0 ? { ...hit, chance: 0.4 } : hit)),
    }
    const state = projectFromRings([withChance], { probabilityMode: "seeded", seed: 99 })
    expect(captureCycle(state)).toEqual(captureCycle(state))
  })

  it("omits muted rings, disabled hits, and chance 0", () => {
    const kick = makeDefaultRing(0, 7)
    const snare = makeDefaultRing(1, 7)
    const mutedKick = { ...kick, muted: true }
    const disabledSnare = {
      ...snare,
      hits: snare.hits.map((hit, index) => (index === 0 ? { ...hit, enabled: false } : hit)),
    }
    const silent = {
      ...makeDefaultRing(2, 7),
      hits: makeDefaultRing(2, 7).hits.map((hit) => ({ ...hit, chance: 0 })),
    }
    const cycle = captureCycle(projectFromRings([mutedKick, disabledSnare, silent]))
    expect(cycle.hits.every((hit) => hit.sound !== "kick")).toBe(true)
    expect(cycle.hits.every((hit) => hit.sound !== "hat")).toBe(true)
    expect(cycle.hits).toHaveLength(disabledSnare.hits.length - 1)
  })

  it("does not mutate project state", () => {
    const state = projectFromRings([makeDefaultRing(0, 3)])
    const before = JSON.stringify(state)
    captureCycle(state)
    expect(JSON.stringify(state)).toBe(before)
  })
})

describe("encodeMidi", () => {
  it("writes a stable GM drum track on channel 10", () => {
    const state = projectFromRings([makeDefaultRing(0, 11), makeDefaultRing(1, 11)])
    const bytes = encodeMidi(captureCycle(state))
    const again = encodeMidi(captureCycle(state))
    expect(bytes).toEqual(again)
    const midi = new Midi(bytes)
    expect(midi.tracks[0]?.channel).toBe(9)
    const notes = midi.tracks[0]?.notes ?? []
    expect(notes.some((note) => note.midi === GM_DRUM_NOTES.kick && note.time === 0)).toBe(true)
    expect(notes.some((note) => note.midi === GM_DRUM_NOTES.snare)).toBe(true)
  })
})
