/** Distinct accent per ring for selection chrome and contextual top controls. */
const RING_ACCENTS = [
  "#c8f05a",
  "#5ac8f0",
  "#f0a05a",
  "#c85af0",
  "#5af0a0",
  "#f05a7a",
  "#a0f05a",
  "#5a7af0",
] as const

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const normalized = hex.trim().replace(/^#/, "")
  if (normalized.length !== 6) return { h: 210, s: 50, l: 50 }

  const r = parseInt(normalized.slice(0, 2), 16) / 255
  const g = parseInt(normalized.slice(2, 4), 16) / 255
  const b = parseInt(normalized.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: l * 100 }

  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  h /= 6

  return { h: h * 360, s: s * 100, l: l * 100 }
}

function hsl(h: number, s: number, l: number): string {
  return `hsl(${h.toFixed(1)} ${s.toFixed(1)}% ${l.toFixed(1)}%)`
}

export function ringAccent(index: number): string {
  return RING_ACCENTS[Math.max(0, index) % RING_ACCENTS.length] ?? RING_ACCENTS[0]
}

/**
 * Velocity → brightness on a ring accent hue.
 * Low velocity reads dim and muted; high velocity reads brighter with the ring tint.
 */
export function ringHitPadColors(
  accent: string,
  velocity: number,
): {
  highlight: string
  face: string
  shade: string
} {
  const v = clamp(velocity, 0, 1)
  const { h, s } = hexToHsl(accent)
  const sat = Math.max(14, s * (0.32 + v * 0.68))
  const faceL = 24 + v * 40
  const highlightL = Math.min(92, faceL + 24 + v * 6)
  const shadeL = Math.max(8, faceL - 14)
  return {
    highlight: hsl(h, sat + 4, highlightL),
    face: hsl(h, sat, faceL),
    shade: hsl(h, sat + 2, shadeL),
  }
}

/** Knob arc colors from ring accent. Active stroke stays at full ring brightness. */
export function ringControlColors(accent: string): {
  track: string
  active: string
} {
  const { h, s } = hexToHsl(accent)
  return {
    track: hsl(h, Math.max(10, s * 0.18), 14),
    active: accent,
  }
}
