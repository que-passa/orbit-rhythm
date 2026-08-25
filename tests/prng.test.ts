import { describe, expect, it } from "vitest"
import { deterministic01 } from "../src/lib/prng"

describe("deterministic probability primitive", () => {
  it("is stable for the same key", () => {
    const a = deterministic01(42, "ring-a", "hit-a", 7)
    const b = deterministic01(42, "ring-a", "hit-a", 7)
    expect(a).toBe(b)
  })

  it("changes when cycle changes", () => {
    const a = deterministic01(42, "ring-a", "hit-a", 7)
    const b = deterministic01(42, "ring-a", "hit-a", 8)
    expect(a).not.toBe(b)
  })

  it("returns values in [0, 1)", () => {
    for (let i = 0; i < 100; i += 1) {
      const value = deterministic01(1234, "ring", "hit", i)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})
