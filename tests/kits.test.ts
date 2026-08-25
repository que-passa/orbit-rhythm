import { describe, expect, it } from "vitest"
import { adjacentKitId, DEFAULT_KIT_ID, KITS } from "../src/lib/kits"

describe("adjacentKitId", () => {
  it("steps forward and backward through kits", () => {
    const start = DEFAULT_KIT_ID
    const next = adjacentKitId(start, 1)
    expect(next).not.toBe(start)
    expect(adjacentKitId(next, -1)).toBe(start)
  })

  it("wraps at both ends", () => {
    const first = KITS[0].id
    const last = KITS[KITS.length - 1].id
    expect(adjacentKitId(first, -1)).toBe(last)
    expect(adjacentKitId(last, 1)).toBe(first)
  })
})
