import { describe, expect, it } from "vitest"
import { peakHitFlashFilter } from "../src/lib/hit-flash"

describe("peakHitFlashFilter", () => {
  it("lifts brightness/saturate/sepia without rewriting drop-shadows", () => {
    const rest =
      "brightness(1) saturate(1) sepia(0) drop-shadow(rgb(0, 0, 0) 0px 1px 1.5px)"
    expect(peakHitFlashFilter(rest)).toBe(
      "brightness(1.72) saturate(1.28) sepia(0.18) drop-shadow(rgb(0, 0, 0) 0px 1px 1.5px)",
    )
  })

  it("keeps a selected pad's extra glow in the filter list", () => {
    const rest =
      "brightness(1) saturate(1) sepia(0) drop-shadow(rgb(200, 240, 90) 0px 0px 3px) drop-shadow(rgb(0, 0, 0) 0px 1px 1.5px)"
    const peak = peakHitFlashFilter(rest)
    expect(peak.startsWith("brightness(1.72) saturate(1.28) sepia(0.18)")).toBe(true)
    expect(peak).toContain("drop-shadow(rgb(200, 240, 90) 0px 0px 3px)")
  })

  it("leaves unmatched filters unchanged so WAAPI will not run a no-op peak", () => {
    expect(peakHitFlashFilter("none")).toBe("none")
  })
})
