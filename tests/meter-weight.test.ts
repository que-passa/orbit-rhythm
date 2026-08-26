import { describe, expect, it } from "vitest"
import {
  isAndStep,
  isBackbeatStep,
  isBarDownbeat,
  isBeatStep,
  baseVelocityFromWeight,
  generatedVelocity,
  metricWeight,
  normalizedMetricWeight,
  VELOCITY_BASE_MIN,
  VELOCITY_BASE_SPAN,
  VELOCITY_RESIDUAL_SPAN,
} from "../src/lib/meter-weight"
import { rankStepsForRole, roleStepScore } from "../src/lib/roles"

const fourFour16 = { resolution: 16, beatsPerBar: 4, stepsPerBeat: 4 }

describe("metricWeight 4/4 16ths", () => {
  it("ranks bar downbeat above half-bar above other beats above 8ths above 16ths", () => {
    const w = (step: number) => metricWeight(step, 16, 4, 4)
    expect(w(0)).toBeGreaterThan(w(8))
    expect(w(8)).toBeGreaterThan(w(4))
    expect(w(4)).toBe(w(12))
    expect(w(4)).toBeGreaterThan(w(2))
    expect(w(2)).toBe(w(6))
    expect(w(2)).toBeGreaterThan(w(1))
    expect(w(1)).toBe(w(3))
  })

  it("gives the same weight to matching steps in a 2-bar cycle", () => {
    expect(metricWeight(0, 32, 4, 4)).toBe(metricWeight(16, 32, 4, 4))
    expect(metricWeight(4, 32, 4, 4)).toBe(metricWeight(20, 32, 4, 4))
  })

  it("normalizes the downbeat to 1", () => {
    expect(normalizedMetricWeight(0, 16, 4, 4)).toBe(1)
    expect(normalizedMetricWeight(1, 16, 4, 4)).toBeLessThan(1)
  })
})

describe("generated velocity from metric weight", () => {
  it("ranks downbeat above offbeat by more than the residual span", () => {
    const downbeat = baseVelocityFromWeight(0, 16, 4, 4)
    const offbeat = baseVelocityFromWeight(1, 16, 4, 4)
    expect(downbeat).toBe(VELOCITY_BASE_MIN + VELOCITY_BASE_SPAN)
    expect(downbeat - offbeat).toBeGreaterThan(VELOCITY_RESIDUAL_SPAN)
  })

  it("keeps residual from flipping beat-1 vs a weak 16th", () => {
    const downMin = generatedVelocity(0, 16, 4, 4, 0)
    const offMax = generatedVelocity(1, 16, 4, 4, 1)
    expect(downMin).toBeGreaterThan(offMax)
  })
})

describe("metricWeight 3/4 and triplets", () => {
  it("has no half-bar boost on 3/4 16ths", () => {
    const w = (step: number) => metricWeight(step, 12, 3, 4)
    expect(w(0)).toBeGreaterThan(w(4))
    expect(w(4)).toBe(w(8))
  })

  it("follows the triplet 8th grid, not an assumed 16th grid", () => {
    const w = (step: number) => metricWeight(step, 12, 4, 3)
    expect(isBeatStep(0, 12, 4, 3)).toBe(true)
    expect(isBeatStep(3, 12, 4, 3)).toBe(true)
    expect(isBeatStep(1, 12, 4, 3)).toBe(false)
    expect(w(0)).toBeGreaterThan(w(6))
    expect(w(6)).toBeGreaterThan(w(3))
    expect(w(3)).toBe(w(9))
    expect(w(3)).toBeGreaterThan(w(1))
  })
})

describe("beat / backbeat predicates", () => {
  it("marks 4/4 16th beats and 2-and-4 backbeats", () => {
    expect([0, 4, 8, 12].every((s) => isBeatStep(s, 16, 4, 4))).toBe(true)
    expect(isBackbeatStep(4, 16, 4, 4)).toBe(true)
    expect(isBackbeatStep(12, 16, 4, 4)).toBe(true)
    expect(isBackbeatStep(0, 16, 4, 4)).toBe(false)
    expect(isBackbeatStep(8, 16, 4, 4)).toBe(false)
    expect(isAndStep(2, 16, 4, 4)).toBe(true)
    expect(isBarDownbeat(0, 16, 4, 4)).toBe(true)
    expect(isBarDownbeat(8, 16, 4, 4)).toBe(false)
  })

  it("marks beat 2 as the 3/4 backbeat", () => {
    expect(isBackbeatStep(4, 12, 3, 4)).toBe(true)
    expect(isBackbeatStep(0, 12, 3, 4)).toBe(false)
    expect(isBackbeatStep(8, 12, 3, 4)).toBe(false)
  })
})

describe("roleStepScore", () => {
  const allSteps = Array.from({ length: 16 }, (_, i) => i)

  it("prefers 4-on-the-floor for kick", () => {
    expect(rankStepsForRole("kick", allSteps, fourFour16).slice(0, 4).sort((a, b) => a - b)).toEqual([
      0, 4, 8, 12,
    ])
    expect(roleStepScore("kick", 0, fourFour16)).toBeGreaterThan(roleStepScore("kick", 4, fourFour16))
  })

  it("prefers 2 and 4 for snare and clap, not 1 and 3", () => {
    expect(rankStepsForRole("snare", allSteps, fourFour16).slice(0, 2).sort((a, b) => a - b)).toEqual([
      4, 12,
    ])
    expect(rankStepsForRole("clap", allSteps, fourFour16).slice(0, 2).sort((a, b) => a - b)).toEqual([
      4, 12,
    ])
    expect(roleStepScore("snare", 4, fourFour16)).toBeGreaterThan(roleStepScore("snare", 0, fourFour16))
    expect(roleStepScore("snare", 4, fourFour16)).toBeGreaterThan(roleStepScore("snare", 8, fourFour16))
  })

  it("does not collapse hats onto step 0", () => {
    expect(roleStepScore("hat", 2, fourFour16)).toBeGreaterThan(roleStepScore("hat", 0, fourFour16))
    const top = rankStepsForRole("hat", allSteps, fourFour16).slice(0, 4).sort((a, b) => a - b)
    expect(top).toEqual([2, 6, 10, 14])
    expect(top).not.toContain(0)
  })

  it("prefers tom downbeats and rim offbeat ands", () => {
    expect(rankStepsForRole("tom", allSteps, fourFour16).slice(0, 4).sort((a, b) => a - b)).toEqual([
      0, 4, 8, 12,
    ])
    expect(rankStepsForRole("rim", allSteps, fourFour16).slice(0, 4).sort((a, b) => a - b)).toEqual([
      2, 6, 10, 14,
    ])
  })
})
