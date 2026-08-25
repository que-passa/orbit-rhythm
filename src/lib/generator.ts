import {
  DEFAULT_METER_FRAME,
  MAX_RESOLUTION,
  clampBeatsPerBar,
  clampSubdivision,
  effectiveResolution,
  normalizeMeterFrame,
  type MeterFrame,
  type Subdivision,
} from "./meter"
import { deterministic01 } from "./prng"
import type { GlobalMacros, Hit, MutateSnapshot, Ring, SoundKind } from "./types"

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

let idCounter = 0

/** Runtime ids for rings / manual hits. Musical hit identity uses ring.hitSeq instead. */
export function newId(prefix: string): string {
  idCounter += 1
  return `${prefix}-${idCounter.toString(36)}`
}

/** Shared seed schedule for ring creation and Busy morphs. */
export function ringSeed(seed: number, index: number): number {
  return seed + index * 1009
}

export function wrapPhase(phase: number): number {
  const wrapped = phase % 1
  return wrapped < 0 ? wrapped + 1 : wrapped
}

export function circularDistance(a: number, b: number): number {
  const d = Math.abs(wrapPhase(a) - wrapPhase(b))
  return Math.min(d, 1 - d)
}

export function snapPhase(phase: number, resolution: number): number {
  const safeResolution = Math.max(1, Math.round(resolution))
  const step = Math.round(wrapPhase(phase) * safeResolution) % safeResolution
  return step / safeResolution
}

export function displayedPhase(ring: Ring, hit: Hit): number {
  return wrapPhase(hit.phase + ring.rotation)
}

export function densityTarget(ring: Ring): number {
  return Math.max(0, Math.min(ring.resolution, Math.round(ring.density)))
}

export function isDensityOverConstrained(ring: Ring): boolean {
  return ring.hits.length > densityTarget(ring)
}

function phaseStep(phase: number, resolution: number): number {
  return Math.round(wrapPhase(phase) * resolution) % resolution
}

function cloneHit(hit: Hit): Hit {
  return { ...hit, grooveResidual: hit.grooveResidual ?? 0 }
}

function ensureLatent(ring: Ring): Hit[] {
  return (ring.latentHits ?? []).map(cloneHit)
}

export function lerpPhase(a: number, b: number, t: number): number {
  let delta = wrapPhase(b) - wrapPhase(a)
  if (delta > 0.5) delta -= 1
  if (delta < -0.5) delta += 1
  return wrapPhase(a + delta * clamp01(t))
}

/** Signed phase delta in (-0.5, 0.5]. */
export function signedPhaseDelta(from: number, to: number): number {
  let delta = wrapPhase(to) - wrapPhase(from)
  if (delta > 0.5) delta -= 1
  if (delta <= -0.5) delta += 1
  return delta
}

/**
 * Bresenham/Bjorklund-style onset steps: k pulses spaced across n steps.
 * Deterministic even pole for Groove.
 */
export function euclideanOnsets(pulses: number, steps: number): number[] {
  const n = Math.max(0, Math.floor(steps))
  const k = Math.max(0, Math.min(Math.floor(pulses), n))
  if (k === 0 || n === 0) return []
  if (k === n) return Array.from({ length: n }, (_, i) => i)

  const onsets: number[] = []
  let err = 0
  for (let step = 0; step < n; step += 1) {
    err += k
    if (err >= n) {
      err -= n
      onsets.push(step)
    }
  }
  return onsets
}

function freeStepsForRing(ring: Ring, pinned: Hit[]): number[] {
  const occupied = occupiedStepSet(pinned, ring.resolution)
  const free: number[] = []
  for (let step = 0; step < ring.resolution; step += 1) {
    if (!occupied.has(step)) free.push(step)
  }
  return free
}

function evenStepsFromFree(k: number, freeSteps: number[]): number[] {
  if (k <= 0) return []
  if (k >= freeSteps.length) return [...freeSteps].sort((a, b) => a - b)
  const idxs = euclideanOnsets(k, freeSteps.length)
  return idxs.map((index) => freeSteps[index]).sort((a, b) => a - b)
}

function clusterStepsFromFree(k: number, freeSteps: number[], resolution: number): number[] {
  if (k <= 0) return []
  const ranked = [...freeSteps].sort((a, b) => {
    const da = Math.min(a, resolution - a)
    const db = Math.min(b, resolution - b)
    return da - db || a - b
  })
  return ranked.slice(0, Math.min(k, ranked.length)).sort((a, b) => a - b)
}

type ContinuumSlot = { even: number; cluster: number }

/** Stable id-ordered continuum slots for each unpinned pattern hit. */
function continuumSlots(ring: Ring): Map<string, ContinuumSlot> {
  const pattern = [...ring.hits, ...ensureLatent(ring)]
  const pinned = pattern.filter((hit) => hit.pinned)
  const unpinned = pattern.filter((hit) => !hit.pinned)
  const free = freeStepsForRing(ring, pinned)
  const k = unpinned.length
  const even = evenStepsFromFree(k, free)
  const cluster = clusterStepsFromFree(k, free, ring.resolution)
  const ordered = [...unpinned].sort((a, b) => a.id.localeCompare(b.id))
  const map = new Map<string, ContinuumSlot>()
  for (let i = 0; i < ordered.length; i += 1) {
    map.set(ordered[i].id, {
      even: (even[i] ?? ordered[i].phase * ring.resolution) / ring.resolution,
      cluster: (cluster[i] ?? ordered[i].phase * ring.resolution) / ring.resolution,
    })
  }
  return map
}

/**
 * Capture residuals so phase = continuum(distribution) + residual.
 * Call after any non-Groove phase authorship (density, mutate, drag, manual).
 */
export function syncGrooveResiduals(ring: Ring): Ring {
  const next: Ring = {
    ...ring,
    hits: ring.hits.map(cloneHit),
    latentHits: ensureLatent(ring),
    hitSeq: ring.hitSeq ?? 0,
  }
  const slots = continuumSlots(next)
  const apply = (hit: Hit): void => {
    if (hit.pinned) {
      hit.grooveResidual = 0
      return
    }
    const slot = slots.get(hit.id)
    if (!slot) {
      hit.grooveResidual = 0
      return
    }
    const continuum = lerpPhase(slot.cluster, slot.even, next.distribution)
    hit.grooveResidual = signedPhaseDelta(continuum, hit.phase)
  }
  next.hits.forEach(apply)
  next.latentHits.forEach(apply)
  return next
}

/**
 * Absolute Groove mapping: phase = lerp(cluster, even, distribution) + residual.
 * Same distribution ⇒ same phases (residuals unchanged). A→B→A restores.
 * Snapped rings resolve to unique steps so Busy park/restore stays invertible.
 */
export function applyGrooveDistribution(ring: Ring, _seed: number = 0): Ring {
  const next: Ring = {
    ...ring,
    hits: ring.hits.map(cloneHit),
    latentHits: ensureLatent(ring),
    hitSeq: ring.hitSeq ?? 0,
  }
  const slots = continuumSlots(next)
  const pinned = [...next.hits, ...next.latentHits].filter((hit) => hit.pinned)
  const unpinned = [...next.hits, ...next.latentHits].filter((hit) => !hit.pinned)

  const desired = unpinned.map((hit) => {
    const slot = slots.get(hit.id)
    const continuum = slot
      ? lerpPhase(slot.cluster, slot.even, next.distribution)
      : hit.phase
    return {
      hit,
      phase: wrapPhase(continuum + (hit.grooveResidual ?? 0)),
    }
  })

  if (next.snap) {
    const occupied = occupiedStepSet(pinned, next.resolution)
    const ordered = [...desired].sort(
      (a, b) => a.phase - b.phase || a.hit.id.localeCompare(b.hit.id),
    )
    for (const item of ordered) {
      let phase = snapPhase(item.phase, next.resolution)
      let step = phaseStep(phase, next.resolution)
      if (occupied.has(step)) {
        phase = nearestFreePhase(item.phase, next.resolution, occupied)
        step = phaseStep(phase, next.resolution)
      }
      item.hit.phase = phase
      occupied.add(step)
    }
  } else {
    for (const item of desired) {
      item.hit.phase = item.phase
    }
  }

  return next
}

function occupiedStepSet(hits: Hit[], resolution: number, exceptId?: string): Set<number> {
  return new Set(
    hits
      .filter((hit) => hit.id !== exceptId)
      .map((hit) => phaseStep(hit.phase, resolution)),
  )
}

/** Active + latent steps — Mutate/Groove must not steal parked slots. */
function patternOccupied(ring: Ring, exceptId?: string): Set<number> {
  return occupiedStepSet([...ring.hits, ...ensureLatent(ring)], ring.resolution, exceptId)
}

function nearestDistanceToHits(candidatePhase: number, hits: Hit[]): number {
  if (hits.length === 0) return 1
  return Math.min(...hits.map((hit) => circularDistance(candidatePhase, hit.phase)))
}

/** Score a free step given the hits that would already be present. */
function candidateScore(ring: Ring, hits: Hit[], step: number, seed: number): number {
  const phase = step / ring.resolution
  const minDistance = nearestDistanceToHits(phase, hits)
  const evenScore = minDistance
  const clusterScore = 0.5 - Math.abs(minDistance - 1 / Math.max(2, ring.resolution))
  // Tiny stable tie-break only — Variation must not bleed into density placement.
  const noise = (deterministic01(seed, ring.id, step, hits.length) - 0.5) * 0.02
  // Prefer the global downbeat for the first onset so rotation 0 means “starts on 1”.
  const downbeatBias = hits.length === 0 && step === 0 ? 0.05 : 0
  return ring.distribution * evenScore + (1 - ring.distribution) * clusterScore + noise + downbeatBias
}

function nextHitId(ring: Ring): { id: string; hitSeq: number } {
  const hitSeq = (ring.hitSeq ?? 0) + 1
  return { id: `hit-${ring.id}-${hitSeq}`, hitSeq }
}

function createGeneratedHit(ring: Ring, step: number, seed: number): Hit {
  const { id, hitSeq } = nextHitId(ring)
  ring.hitSeq = hitSeq
  const variation = deterministic01(seed, ring.id, step, "velocity")
  return {
    id,
    phase: step / ring.resolution,
    velocity: 0.72 + variation * 0.24,
    chance: 1,
    enabled: true,
    pinned: false,
    source: "generated",
    grooveResidual: 0,
  }
}

function pickBestFreeStep(ring: Ring, hits: Hit[], seed: number): number | null {
  const occupied = occupiedStepSet(hits, ring.resolution)
  let bestStep: number | null = null
  let bestScore = Number.NEGATIVE_INFINITY

  for (let step = 0; step < ring.resolution; step += 1) {
    if (occupied.has(step)) continue
    const score = candidateScore(ring, hits, step, seed)
    if (score > bestScore) {
      bestScore = score
      bestStep = step
    }
  }

  return bestStep
}

function redundancyScore(hit: Hit, others: Hit[]): number {
  if (others.length === 0) return 1
  return nearestDistanceToHits(hit.phase, others)
}

/**
 * Incremental density morph. Reductions park unpinned hits in latentHits (LIFO);
 * increases restore latent hits before creating new ones — invertible Busy/Density.
 */
export function reconcileDensity(ring: Ring, seed: number): Ring {
  const next: Ring = {
    ...ring,
    hits: ring.hits.map(cloneHit),
    latentHits: ensureLatent(ring),
    hitSeq: ring.hitSeq ?? 0,
  }
  const target = densityTarget(next)

  while (next.hits.length < target) {
    let restored: Hit | null = null
    while (next.latentHits.length > 0) {
      const candidate = next.latentHits.pop()!
      const occupied = occupiedStepSet(next.hits, next.resolution)
      let phase = candidate.phase
      const step = phaseStep(phase, next.resolution)
      if (occupied.has(step)) {
        // Keep identity; nudge only if Groove/edits caused a step clash.
        phase = nearestFreePhase(phase, next.resolution, occupied)
      }
      restored = { ...cloneHit(candidate), phase }
      break
    }
    if (restored) {
      next.hits.push(restored)
      continue
    }

    const step = pickBestFreeStep(next, next.hits, seed)
    if (step === null) break
    next.hits.push(createGeneratedHit(next, step, seed))
  }

  while (next.hits.length > target) {
    const removable = next.hits.filter((hit) => !hit.pinned)
    if (removable.length === 0) break

    let victim = removable[0]
    let victimScore = Number.POSITIVE_INFINITY
    for (const hit of removable) {
      const others = next.hits.filter((candidate) => candidate.id !== hit.id)
      const score = redundancyScore(hit, others)
      if (score < victimScore || (score === victimScore && hit.id < victim.id)) {
        victim = hit
        victimScore = score
      }
    }
    next.hits = next.hits.filter((hit) => hit.id !== victim.id)
    next.latentHits.push(cloneHit(victim))
  }

  return syncGrooveResiduals(next)
}

/**
 * Explicit rebuild from pins (Reset / destructive). Clears latent state.
 * Prefer reconcileDensity for exploration morphs.
 */
export function materializeDensity(ring: Ring, seed: number): Ring {
  const pinned = ring.hits.filter((hit) => hit.pinned).map(cloneHit)
  return reconcileDensity({ ...ring, hits: pinned, latentHits: [] }, seed)
}

export function densityFromBusy(busyAnchor: number, intensity: number, resolution: number): number {
  const amount = Math.max(0.05, Math.min(1, intensity))
  const anchor = Math.max(1, Math.min(resolution, Math.round(busyAnchor)))
  return Math.max(1, Math.min(resolution, Math.round(anchor * amount)))
}

/** Update busyAnchor so the current density is what Busy produces at `intensity`. */
export function busyAnchorFromDensity(density: number, intensity: number, resolution: number): number {
  const amount = Math.max(0.05, Math.min(1, intensity))
  const target = Math.max(0, Math.min(resolution, Math.round(density)))
  return Math.max(1, Math.min(resolution, Math.round(target / amount)))
}

function nearestFreePhase(target: number, resolution: number, occupied: Set<number>): number {
  const start = Math.round(wrapPhase(target) * resolution) % resolution
  if (!occupied.has(start)) return start / resolution

  for (let delta = 1; delta < resolution; delta += 1) {
    const clockwise = (start + delta) % resolution
    if (!occupied.has(clockwise)) return clockwise / resolution
    const counter = (start - delta + resolution) % resolution
    if (!occupied.has(counter)) return counter / resolution
  }
  return start / resolution
}

function remapHitsToResolution(hits: Hit[], nextResolution: number, occupied: Set<number>): void {
  const ordered = [...hits].sort((a, b) => Number(b.pinned) - Number(a.pinned))
  for (const hit of ordered) {
    const preferred = snapPhase(hit.phase, nextResolution)
    let mapped = preferred
    let mappedStep = phaseStep(mapped, nextResolution)
    if (occupied.has(mappedStep)) {
      mapped = nearestFreePhase(hit.phase, nextResolution, occupied)
      mappedStep = phaseStep(mapped, nextResolution)
    }
    hit.phase = mapped
    occupied.add(mappedStep)
  }
}

/**
 * Preserve fill fraction when the step grid grows/shrinks.
 * density 0 stays 0; busyAnchor stays at least 1 so Busy=100% still means “full authored fill”.
 */
export function scaleCountsForResolution(
  density: number,
  busyAnchor: number,
  fromResolution: number,
  toResolution: number,
): { density: number; busyAnchor: number } {
  const from = Math.max(1, Math.round(fromResolution))
  const to = Math.max(1, Math.round(toResolution))
  if (from === to) {
    return {
      density: Math.max(0, Math.min(to, Math.round(density))),
      busyAnchor: Math.max(1, Math.min(to, Math.round(busyAnchor))),
    }
  }
  const scale = to / from
  const nextDensity =
    density <= 0 ? 0 : Math.max(0, Math.min(to, Math.round(density * scale)))
  const nextAnchor = Math.max(1, Math.min(to, Math.round(Math.max(1, busyAnchor) * scale)))
  return { density: nextDensity, busyAnchor: nextAnchor }
}

/**
 * Retarget a ring onto a new step count.
 * Preserves fill fraction (density/resolution and busyAnchor/resolution), remaps phases,
 * then reconcileDensity morphs hits to the scaled density.
 */
export function changeResolution(ring: Ring, resolution: number, seed = 0): Ring {
  const nextResolution = Math.max(1, Math.min(MAX_RESOLUTION, Math.round(resolution)))
  if (nextResolution === ring.resolution) return ring
  const scaled = scaleCountsForResolution(
    ring.density,
    ring.busyAnchor,
    ring.resolution,
    nextResolution,
  )
  const next: Ring = {
    ...ring,
    resolution: nextResolution,
    density: scaled.density,
    busyAnchor: scaled.busyAnchor,
    hits: ring.hits.map(cloneHit),
    latentHits: ensureLatent(ring),
    hitSeq: ring.hitSeq ?? 0,
  }

  if (ring.snap) {
    const occupied = new Set<number>()
    remapHitsToResolution(next.hits, nextResolution, occupied)
    remapHitsToResolution(next.latentHits, nextResolution, occupied)
  }

  return reconcileDensity(syncGrooveResiduals(next), seed)
}

/** Recompute cached resolution from global frame + ring inherit/override fields. */
export function syncRingResolution(ring: Ring, frame: MeterFrame, seed = 0): Ring {
  return changeResolution(ring, effectiveResolution(ring, frame), seed)
}

/** Apply a new global meter frame; inheriting rings morph, overridden fields stay locked. */
export function applyMeterFrameToRings(rings: Ring[], frame: MeterFrame, seed = 0): Ring[] {
  const normalized = normalizeMeterFrame(frame)
  return rings.map((ring, index) => syncRingResolution(ring, normalized, ringSeed(seed, index)))
}

/** Set or clear local meter override (`null` = follow global). */
export function setRingBeatsPerBar(
  ring: Ring,
  beatsPerBar: number | null,
  frame: MeterFrame,
  seed = 0,
): Ring {
  const next: Ring = {
    ...ring,
    beatsPerBar: beatsPerBar === null ? null : clampBeatsPerBar(beatsPerBar),
  }
  return syncRingResolution(next, frame, seed)
}

/** Set or clear local triplet override (`null` = follow global). */
export function setRingTriplet(
  ring: Ring,
  triplet: boolean | null,
  frame: MeterFrame,
  seed = 0,
): Ring {
  const next: Ring = {
    ...ring,
    triplet,
  }
  return syncRingResolution(next, frame, seed)
}

/** Set or clear local subdivision override (`null` = follow global). */
export function setRingSubdivision(
  ring: Ring,
  subdivision: Subdivision | null,
  frame: MeterFrame,
  seed = 0,
): Ring {
  const next: Ring = {
    ...ring,
    subdivision: subdivision === null ? null : clampSubdivision(subdivision),
  }
  return syncRingResolution(next, frame, seed)
}

export function applyVariation(ring: Ring, seed: number): Ring {
  if (ring.variation <= 0) return ring
  const next: Ring = {
    ...ring,
    hits: ring.hits.map(cloneHit),
    latentHits: ensureLatent(ring),
    hitSeq: ring.hitSeq ?? 0,
  }
  const occupied = patternOccupied(next)
  const candidates = next.hits.filter((hit) => !hit.pinned)
  const moveCount = Math.min(candidates.length, Math.max(1, Math.round(candidates.length * ring.variation * 0.5)))
  const maxDelta = Math.max(1, Math.round(ring.variation * Math.max(1, ring.resolution / 4)))

  const ranked = [...candidates].sort(
    (a, b) =>
      deterministic01(seed, next.id, b.id, "var-rank") - deterministic01(seed, next.id, a.id, "var-rank"),
  )

  for (const hit of ranked.slice(0, moveCount)) {
    const oldStep = phaseStep(hit.phase, next.resolution)
    occupied.delete(oldStep)
    const raw = deterministic01(seed, next.id, hit.id, "var-delta")
    const sign = deterministic01(seed, next.id, hit.id, "var-sign") > 0.5 ? 1 : -1
    const magnitude = 1 + Math.floor(raw * maxDelta)
    const desired = (oldStep + sign * magnitude + next.resolution) % next.resolution
    let chosen = desired
    if (occupied.has(chosen)) {
      const phase = nearestFreePhase(desired / next.resolution, next.resolution, occupied)
      chosen = phaseStep(phase, next.resolution)
    }
    hit.phase = chosen / next.resolution
    occupied.add(chosen)
  }

  return syncGrooveResiduals(next)
}

/**
 * Invertible Groove: absolute even↔cluster continuum + per-hit residual.
 * Same distribution restores the same phases (residuals unchanged).
 */
export function morphDistribution(ring: Ring, seed: number): Ring {
  return applyGrooveDistribution(ring, seed)
}

/** Stronger reassignment used for tests / explicit rebuilds — prefer morphDistribution in the UI. */
export function redistribute(ring: Ring, seed: number): Ring {
  const next: Ring = {
    ...ring,
    hits: ring.hits.map(cloneHit),
    latentHits: ensureLatent(ring),
    hitSeq: ring.hitSeq ?? 0,
  }
  const pinned = next.hits.filter((hit) => hit.pinned)
  const unpinned = next.hits.filter((hit) => !hit.pinned)
  if (unpinned.length === 0) return next

  const workingHits: Hit[] = [...pinned]
  const targets: number[] = []
  for (let i = 0; i < unpinned.length; i += 1) {
    const step = pickBestFreeStep(next, workingHits, seed + i * 101)
    if (step === null) break
    const generated = createGeneratedHit(next, step, seed + i * 101)
    workingHits.push(generated)
    targets.push(generated.phase)
  }

  const existing = [...unpinned].sort((a, b) => a.phase - b.phase)
  const sortedTargets = targets.sort((a, b) => a - b)
  const reassigned = existing.map((hit, index) => ({ ...hit, phase: sortedTargets[index] ?? hit.phase }))
  next.hits = [...pinned, ...reassigned]
  return syncGrooveResiduals(next)
}

interface RingProfile {
  name: string
  sound: SoundKind
  /** null = inherit global meter. */
  beatsPerBar: number | null
  /** null = inherit global subdivision. */
  subdivision: Subdivision | null
  /** null = inherit global triplet. */
  triplet: boolean | null
  density: number
  rotation: number
  distribution: number
  variation: number
}

const PROFILES: RingProfile[] = [
  { name: "Kick", sound: "kick", beatsPerBar: null, subdivision: null, triplet: null, density: 4, rotation: 0, distribution: 1, variation: 0.08 },
  { name: "Snare", sound: "snare", beatsPerBar: null, subdivision: null, triplet: null, density: 2, rotation: 0.25, distribution: 1, variation: 0.05 },
  { name: "Hat", sound: "hat", beatsPerBar: null, subdivision: null, triplet: null, density: 8, rotation: 0, distribution: 0.92, variation: 0.12 },
  { name: "Clap", sound: "clap", beatsPerBar: null, subdivision: null, triplet: null, density: 2, rotation: 0.25, distribution: 0.8, variation: 0.16 },
  /** Tom defaults to a 3/4 grid inside the shared cycle (polymeter vs global 4/4). */
  { name: "Tom", sound: "tom", beatsPerBar: 3, subdivision: null, triplet: null, density: 3, rotation: 0, distribution: 0.88, variation: 0.2 },
  { name: "Rim", sound: "rim", beatsPerBar: null, subdivision: null, triplet: null, density: 3, rotation: 0.125, distribution: 0.72, variation: 0.18 },
]

export function makeRingFromSound(
  sound: SoundKind,
  index: number,
  seed: number,
  frame: MeterFrame = DEFAULT_METER_FRAME,
): Ring {
  const profile = PROFILES.find((candidate) => candidate.sound === sound) ?? PROFILES[0]
  const normalized = normalizeMeterFrame(frame)
  const resolution = effectiveResolution(
    {
      beatsPerBar: profile.beatsPerBar,
      subdivision: profile.subdivision,
      triplet: profile.triplet,
    },
    normalized,
  )
  const density = Math.min(profile.density, resolution)
  const ring: Ring = {
    id: newId("ring"),
    name: profile.name,
    sound: profile.sound,
    beatsPerBar: profile.beatsPerBar,
    subdivision: profile.subdivision,
    triplet: profile.triplet,
    resolution,
    density,
    busyAnchor: density,
    distribution: profile.distribution,
    rotation: profile.rotation,
    variation: profile.variation,
    mutationNonce: 0,
    snap: true,
    muted: false,
    hits: [],
    latentHits: [],
    hitSeq: 0,
    mutateSnapshot: null,
  }
  return reconcileDensity(ring, ringSeed(seed, index))
}

export function makeDefaultRing(
  index: number,
  seed: number,
  frame: MeterFrame = DEFAULT_METER_FRAME,
): Ring {
  const profile = PROFILES[index % PROFILES.length]
  return makeRingFromSound(profile.sound, index, seed, frame)
}

export function addManualHit(ring: Ring, phase: number): { ring: Ring; hit: Hit | null } {
  const next: Ring = {
    ...ring,
    hits: ring.hits.map(cloneHit),
    latentHits: ensureLatent(ring),
    hitSeq: ring.hitSeq ?? 0,
  }
  const resolvedPhase = next.snap ? snapPhase(phase, next.resolution) : wrapPhase(phase)
  const step = phaseStep(resolvedPhase, next.resolution)

  if (next.snap && next.hits.some((hit) => phaseStep(hit.phase, next.resolution) === step)) {
    const existing = next.hits.find((hit) => phaseStep(hit.phase, next.resolution) === step) ?? null
    return { ring: next, hit: existing }
  }

  // Manual claim of a parked step drops that latent hit.
  next.latentHits = next.latentHits.filter((hit) => phaseStep(hit.phase, next.resolution) !== step)

  const { id, hitSeq } = nextHitId(next)
  next.hitSeq = hitSeq
  const hit: Hit = {
    id,
    phase: resolvedPhase,
    velocity: 0.85,
    chance: 1,
    enabled: true,
    pinned: true,
    source: "manual",
    grooveResidual: 0,
  }
  next.hits.push(hit)
  next.density = Math.max(next.density, next.hits.length)
  next.busyAnchor = Math.max(next.busyAnchor, next.density)
  return { ring: syncGrooveResiduals(next), hit }
}

export function removeHit(ring: Ring, hitId: string): Ring {
  const nextHits = ring.hits.filter((hit) => hit.id !== hitId)
  const latentHits = ensureLatent(ring).filter((hit) => hit.id !== hitId)
  const density = Math.min(ring.density, nextHits.length)
  return {
    ...ring,
    hits: nextHits,
    latentHits,
    density,
    busyAnchor: Math.min(ring.busyAnchor, Math.max(density, 1)),
  }
}

/** Drop stale selection ids after structural edits. Null selection = object-level nav. */
export function sanitizeSelection(
  rings: Ring[],
  selectedRingId: string | null,
  selectedHitId: string | null,
): { selectedRingId: string | null; selectedHitId: string | null } {
  if (!selectedRingId) {
    return { selectedRingId: null, selectedHitId: null }
  }
  const ring = rings.find((candidate) => candidate.id === selectedRingId) ?? null
  if (!ring) {
    return { selectedRingId: null, selectedHitId: null }
  }
  if (!selectedHitId || !ring.hits.some((hit) => hit.id === selectedHitId)) {
    return { selectedRingId: ring.id, selectedHitId: null }
  }
  return { selectedRingId: ring.id, selectedHitId }
}

export function meanFill(rings: Ring[]): number {
  if (rings.length === 0) return 0
  const sum = rings.reduce((total, ring) => total + ring.density / Math.max(1, ring.resolution), 0)
  return sum / rings.length
}

export function meanDistribution(rings: Ring[]): number {
  if (rings.length === 0) return 1
  return rings.reduce((total, ring) => total + ring.distribution, 0) / rings.length
}

export function meanVariation(rings: Ring[]): number {
  if (rings.length === 0) return 0
  return rings.reduce((total, ring) => total + ring.variation, 0) / rings.length
}

export function macrosFromRings(rings: Ring[]): GlobalMacros {
  return {
    // Busy = 1 means each ring’s busyAnchor densities (authored pattern).
    intensity: 1,
    distribution: clamp01(meanDistribution(rings)),
    variation: clamp01(meanVariation(rings)),
    rotation: 0,
  }
}

/**
 * Absolute Busy mapping — same intensity ⇒ same densities from busyAnchor.
 * Morphs via reconcileDensity (latent park/restore); does not rematerialize.
 */
export function applyGlobalIntensity(rings: Ring[], intensity: number, seed: number): Ring[] {
  const amount = Math.max(0.05, Math.min(1, intensity))
  return rings.map((ring, index) => {
    const density = densityFromBusy(ring.busyAnchor, amount, ring.resolution)
    return reconcileDensity({ ...ring, density }, ringSeed(seed, index))
  })
}

/** Set Distribution on all rings and morph locally (pins + latent preserved). */
export function applyGlobalDistribution(rings: Ring[], distribution: number, seed: number): Ring[] {
  const next = clamp01(distribution)
  return rings.map((ring, index) =>
    morphDistribution({ ...ring, distribution: next }, seed + index * 31),
  )
}

/** Rotate every ring by the same continuous cycle-phase delta. Relative offsets between rings stay. */
export function applyGlobalRotationDelta(rings: Ring[], deltaPhase: number): Ring[] {
  const delta = ((deltaPhase % 1) + 1) % 1
  const signed = delta > 0.5 ? delta - 1 : delta
  if (Math.abs(signed) < 1e-12) return rings

  return rings.map((ring) => ({
    ...ring,
    rotation: wrapPhase(ring.rotation + signed),
  }))
}

export function applyGlobalVariationAmount(rings: Ring[], variation: number): Ring[] {
  const next = clamp01(variation)
  return rings.map((ring) => ({ ...ring, variation: next }))
}

/** Human-readable preview of what the next Mutate press will attempt. */
export function variationHint(variation: number, resolution: number, unpinnedCount: number): string {
  if (variation <= 0 || unpinnedCount <= 0) return "no moves"
  const moveCount = Math.min(
    unpinnedCount,
    Math.max(1, Math.round(unpinnedCount * variation * 0.5)),
  )
  const maxDelta = Math.max(1, Math.round(variation * Math.max(1, resolution / 4)))
  const hitLabel = moveCount === 1 ? "1 hit" : `${moveCount} hits`
  return `~${hitLabel} · ±${maxDelta} steps`
}

export function captureMutateSnapshot(ring: Ring): MutateSnapshot {
  return {
    hits: ring.hits.map(cloneHit),
    latentHits: ensureLatent(ring),
    mutationNonce: ring.mutationNonce,
    hitSeq: ring.hitSeq ?? 0,
  }
}

export function canUndoMutate(ring: Ring): boolean {
  return ring.mutateSnapshot != null
}

export function canUndoMutateAll(rings: Ring[]): boolean {
  return rings.some(canUndoMutate)
}

/**
 * Snapshot current pattern, then apply bounded variation.
 * The first Mutate in a chain captures an anchor; Reset restores it (all mutates in the chain).
 */
export function mutateRing(ring: Ring, seed: number): Ring {
  if (ring.variation <= 0) return ring
  const snapshot = ring.mutateSnapshot ?? captureMutateSnapshot(ring)
  const mutationNonce = ring.mutationNonce + 1
  const next = applyVariation({ ...ring, mutationNonce }, seed)
  return { ...next, mutateSnapshot: snapshot }
}

export function undoMutate(ring: Ring): Ring {
  const snap = ring.mutateSnapshot
  if (!snap) return ring
  return {
    ...ring,
    hits: snap.hits.map(cloneHit),
    latentHits: snap.latentHits.map(cloneHit),
    mutationNonce: snap.mutationNonce,
    hitSeq: snap.hitSeq,
    mutateSnapshot: null,
  }
}

/** Bounded mutate across all rings that have variation > 0. */
export function mutateAllRings(rings: Ring[], seed: number): Ring[] {
  return rings.map((ring, index) => {
    if (ring.variation <= 0) return ring
    return mutateRing(ring, seed + (ring.mutationNonce + 1) * 7919 + index * 101)
  })
}

export function undoMutateAll(rings: Ring[]): Ring[] {
  return rings.map(undoMutate)
}
