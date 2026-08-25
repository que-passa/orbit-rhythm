export function hashString(value: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function mix32(value: number): number {
  let x = value >>> 0
  x ^= x >>> 16
  x = Math.imul(x, 0x7feb352d)
  x ^= x >>> 15
  x = Math.imul(x, 0x846ca68b)
  x ^= x >>> 16
  return x >>> 0
}

export function deterministic01(seed: number, ...parts: Array<string | number>): number {
  let h = mix32(seed >>> 0)
  for (const part of parts) {
    const p = typeof part === "number" ? mix32(Math.floor(part) >>> 0) : hashString(part)
    h = mix32(h ^ p)
  }
  return h / 0x100000000
}
