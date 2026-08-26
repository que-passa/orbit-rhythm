/**
 * 8th-note swing as a view/playback warp (D5).
 *
 * Does not rewrite `hit.phase`. Groove / Density / Mutate stay in unswung
 * authored space. The warp is against the **authored** beat grid (phase 0 =
 * beat 1). `displayedPhase` adds rotation *after* this offset so Rotate spins
 * the already-swung figure instead of re-shuffling it against 12 o’clock.
 *
 * Every onset moves when swing ≠ 0 (layer-agnostic). Intensity is metrical:
 * cycle downbeat least, other beat onsets more, offbeat 8ths most (shuffle).
 * Negative rushes instead of delaying.
 *
 * v1 is 8th-note swing so default hat 8ths actually move. 16th-note swing
 * is a later mode.
 */

export function clampSwing(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(-1, Math.min(1, value))
}

/** Fraction of the 8th-shuffle delay applied at the cycle downbeat (phase 0). */
export const SWING_DOWNBEAT_SLIP = 0.22
/** Fraction of the 8th-shuffle delay applied at other beat onsets. */
export const SWING_BEAT_SLIP = 0.62

function wrap01(phase: number): number {
  const wrapped = phase % 1
  return wrapped < 0 ? wrapped + 1 : wrapped
}

/**
 * Phase offset in (−0.5, 0.5] to add before rotation.
 * `beatsPerCycle` is global `beatsPerBar × bars`.
 */
export function swingOffset(phase: number, swing: number, beatsPerCycle: number): number {
  const amount = clampSwing(swing)
  if (Math.abs(amount) < 1e-12) return 0
  const beats = Math.max(1, beatsPerCycle)
  const pairLength = 1 / beats
  const local = wrap01(phase)
  const beatIndex = Math.floor(local * beats + 1e-12) % beats
  const u = (local % pairLength) / pairLength
  const maxShuffle = 0.5 * amount
  const start = maxShuffle * (beatIndex === 0 ? SWING_DOWNBEAT_SLIP : SWING_BEAT_SLIP)
  const mid = 0.5 + maxShuffle
  const warped = u < 0.5 ? start + (u / 0.5) * (mid - start) : mid + ((u - 0.5) / 0.5) * (1 - mid)
  return (warped - u) * pairLength
}
