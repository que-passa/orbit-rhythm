import { describe, expect, it } from "vitest"
import {
  DEFAULT_METER_FRAME,
  effectiveResolution,
  effectiveStepsPerBeat,
  effectiveTriplet,
  normalizeMeterFrame,
  subdivisionDisplayLabel,
  tripletAllowed,
  type MeterFrame,
  type RingMeterFields,
} from "../src/lib/meter"

const inheritAll: RingMeterFields = {
  beatsPerBar: null,
  subdivision: null,
  triplet: null,
}

describe("subdivision grid", () => {
  const frame: MeterFrame = DEFAULT_METER_FRAME

  it("includes quarter notes in the menu values", () => {
    const quarter: MeterFrame = { ...frame, subdivision: 1, triplet: false }
    expect(effectiveStepsPerBeat(inheritAll, quarter)).toBe(1)
    expect(effectiveResolution(inheritAll, { ...quarter, bars: 1 })).toBe(4)
    expect(subdivisionDisplayLabel(1, false)).toBe("4th")
  })

  it("applies triplet spacing relative to the current subdivision", () => {
    expect(effectiveStepsPerBeat(inheritAll, { ...frame, subdivision: 2, triplet: true })).toBe(3)
    expect(effectiveStepsPerBeat(inheritAll, { ...frame, subdivision: 4, triplet: true })).toBe(6)
    expect(effectiveStepsPerBeat(inheritAll, { ...frame, subdivision: 8, triplet: true })).toBe(12)
    expect(subdivisionDisplayLabel(2, true)).toBe("Trip 8th")
    expect(subdivisionDisplayLabel(4, true)).toBe("Trip 16th")
  })

  it("disables triplet on quarter-note grids", () => {
    expect(tripletAllowed(1)).toBe(false)
    const quarterTrip: MeterFrame = { ...frame, subdivision: 1, triplet: true }
    expect(normalizeMeterFrame(quarterTrip).triplet).toBe(false)
    expect(effectiveTriplet(inheritAll, quarterTrip)).toBe(false)
  })

  it("inherits triplet per ring unless overridden", () => {
    const tripletFrame: MeterFrame = { ...frame, subdivision: 2, triplet: true }
    expect(effectiveTriplet({ ...inheritAll, triplet: null }, tripletFrame)).toBe(true)
    expect(effectiveTriplet({ ...inheritAll, triplet: false }, tripletFrame)).toBe(false)
  })
})
