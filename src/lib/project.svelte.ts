import { createContext } from "svelte"
import { AudioEngine } from "$lib/audio"
import { adjacentRingSelection, ringPaintOrder } from "$lib/geometry"
import {
  addManualHit,
  applyGlobalDistribution,
  applyGlobalIntensity,
  applyGlobalRotationDelta,
  applyGlobalSwingDelta,
  applyGlobalVariationAmount,
  applyMeterFrameToRings,
  busyAnchorFromDensity,
  canUndoMutate,
  canUndoMutateAll,
  densityFromBusy,
  makeDefaultRing,
  makeRingFromSound,
  macrosFromRings,
  morphDistribution,
  mutateAllRings,
  mutateRing,
  reconcileDensity,
  removeHit,
  ringSeed,
  sanitizeSelection,
  setRingBeatsPerBar,
  setRingSubdivision,
  setRingTriplet,
  snapPhase,
  syncGrooveResiduals,
  undoMutate,
  undoMutateAll,
  wrapPhase,
} from "$lib/generator"
import { DEFAULT_KIT_ID } from "$lib/kits"
import { clamp, fromGrooveAmount } from "$lib/labels"
import { DEFAULT_METER_FRAME, effectiveTriplet, type MeterFrame, type Subdivision } from "$lib/meter"
import { hitAtDisplayedStep, subdivisionStepAt } from "$lib/pointer"
import type { Hit, ProbabilityMode, ProjectState, Ring, SoundKind } from "$lib/types"

export const BPM_MIN = 30
export const BPM_MAX = 260

function createInitialState(): ProjectState {
  const seed = 4242
  const frame = DEFAULT_METER_FRAME
  const rings = [makeDefaultRing(0, seed, frame), makeDefaultRing(1, seed, frame)]
  return {
    bpm: 120,
    beatsPerBar: frame.beatsPerBar,
    subdivision: frame.subdivision,
    triplet: frame.triplet,
    bars: frame.bars,
    probabilityMode: "random",
    seed,
    kitId: DEFAULT_KIT_ID,
    rings,
    macros: macrosFromRings(rings),
    selectedRingId: null,
    selectedHitId: null,
  }
}

/**
 * Reactive project controller for the Svelte UI.
 * `state` is `$state.raw` and updated by immutable reassignment so generator/audio
 * always see plain objects (never deep proxies).
 */
export class ProjectController {
  state = $state.raw(createInitialState())
  playing = $state(false)
  /** Ring id waiting for a second Remove click. Ephemeral UI, not project state. */
  removeArmedId = $state<string | null>(null)

  readonly audio: AudioEngine

  constructor() {
    this.audio = new AudioEngine(() => this.getSnapshot())
  }

  /** Plain snapshot for AudioEngine / future generator calls. */
  getSnapshot = (): ProjectState => this.state

  setState = (next: ProjectState): void => {
    this.state = next
  }

  meterFrame = (): MeterFrame => ({
    beatsPerBar: this.state.beatsPerBar,
    subdivision: this.state.subdivision,
    triplet: this.state.triplet,
    bars: this.state.bars,
  })

  selectedRing = (): Ring | null =>
    this.state.rings.find((ring) => ring.id === this.state.selectedRingId) ?? null

  selectedRingIndex = (): number => {
    const id = this.state.selectedRingId
    if (!id) return -1
    return this.state.rings.findIndex((ring) => ring.id === id)
  }

  selectedHit = (): Hit | null => {
    const ring = this.selectedRing()
    return ring?.hits.find((hit) => hit.id === this.state.selectedHitId) ?? null
  }

  setBpm = (bpm: number): void => {
    const next = clamp(Math.round(bpm), BPM_MIN, BPM_MAX)
    if (next === this.state.bpm) return
    this.state = { ...this.state, bpm: next }
    this.audio.resyncTransport()
  }

  setKit = (kitId: string): void => {
    if (kitId === this.state.kitId) return
    this.state = { ...this.state, kitId }
    void this.audio.setKit(kitId)
  }

  setProbabilityMode = (mode: ProbabilityMode): void => {
    if (mode === this.state.probabilityMode) return
    this.state = { ...this.state, probabilityMode: mode }
  }

  setSeed = (seed: number): void => {
    const next = Math.trunc(Number(seed))
    if (!Number.isFinite(next) || next === this.state.seed) return
    this.state = { ...this.state, seed: next }
  }

  setMeterFrame = (field: "beatsPerBar" | "subdivision" | "bars", value: string): void => {
    if (field === "beatsPerBar" || field === "subdivision") {
      this.setTopMeterField(field, value)
      return
    }
    const frame = this.meterFrame()
    const nextFrame: MeterFrame = { ...frame, bars: Number(value) }
    const rings = applyMeterFrameToRings(this.state.rings, nextFrame, this.state.seed)
    this.state = {
      ...this.state,
      beatsPerBar: nextFrame.beatsPerBar,
      subdivision: nextFrame.subdivision,
      triplet: nextFrame.triplet,
      bars: nextFrame.bars,
      rings,
      macros: macrosFromRings(rings),
    }
    this.audio.resyncTransport()
  }

  /** Top Meter/Sub: global defaults at object level, ring override when a ring is selected. */
  setTopMeterField = (field: "beatsPerBar" | "subdivision", value: string): void => {
    const ring = this.selectedRing()
    if (ring) {
      this.setRingMeterOverride(field, value)
      return
    }
    const frame = this.meterFrame()
    const nextFrame: MeterFrame =
      field === "beatsPerBar"
        ? { ...frame, beatsPerBar: Number(value) }
        : { ...frame, subdivision: Number(value) as Subdivision }
    const rings = applyMeterFrameToRings(this.state.rings, nextFrame, this.state.seed)
    this.state = {
      ...this.state,
      beatsPerBar: nextFrame.beatsPerBar,
      subdivision: nextFrame.subdivision,
      triplet: nextFrame.triplet,
      bars: nextFrame.bars,
      rings,
      macros: macrosFromRings(rings),
    }
    this.audio.resyncTransport()
  }

  /** Triplet toggle beside Sub — global default or ring override when selected. */
  toggleTopTriplet = (): void => {
    const ring = this.selectedRing()
    const frame = this.meterFrame()
    if (ring) {
      this.toggleRingTripletOverride(ring.id)
      return
    }
    const nextFrame: MeterFrame = { ...frame, triplet: !frame.triplet }
    const rings = applyMeterFrameToRings(this.state.rings, nextFrame, this.state.seed)
    this.state = {
      ...this.state,
      triplet: nextFrame.triplet,
      rings,
      macros: macrosFromRings(rings),
    }
    this.audio.resyncTransport()
  }

  toggleRingTripletOverride = (ringId: string): void => {
    const frame = this.meterFrame()
    this.updateRing(ringId, (current) => {
      const effective = effectiveTriplet(current, frame)
      if (current.triplet === null) {
        return setRingTriplet(current, !effective, frame, this.state.seed)
      }
      if (current.triplet === frame.triplet) {
        return setRingTriplet(current, null, frame, this.state.seed)
      }
      return setRingTriplet(current, !current.triplet, frame, this.state.seed)
    })
  }

  togglePlayback = async (): Promise<void> => {
    if (this.audio.running) {
      this.audio.stop()
      this.playing = false
      return
    }
    await this.audio.play()
    this.playing = this.audio.running
  }

  stop = (): void => {
    this.audio.stop()
    this.playing = false
  }

  selectRing = (ringId: string, hitId: string | null = null): void => {
    const selection = sanitizeSelection(this.state.rings, ringId, hitId)
    if (
      selection.selectedRingId === this.state.selectedRingId &&
      selection.selectedHitId === this.state.selectedHitId
    ) {
      return
    }
    if (this.removeArmedId && this.removeArmedId !== selection.selectedRingId) {
      this.removeArmedId = null
    }
    this.state = { ...this.state, ...selection }
  }

  /** Layer tab: select ring, or deselect if already selected. */
  toggleSelectRing = (ringId: string): void => {
    if (this.state.selectedRingId === ringId) {
      this.clearSelection()
      return
    }
    this.selectRing(ringId)
  }

  /** Cycle layer tabs All ↔ inner → outer (same as ring radii). */
  selectAdjacentRing = (delta: -1 | 1): void => {
    const nextId = adjacentRingSelection(this.state.rings, this.state.selectedRingId, delta)
    if (nextId === this.state.selectedRingId) return
    if (!nextId) {
      this.clearSelection()
      return
    }
    this.selectRing(nextId)
  }

  /** Digit 1…n → that tab (inner = 1). */
  selectRingAtTab = (tabIndex: number): void => {
    const ring = ringPaintOrder(this.state.rings)[tabIndex]?.ring
    if (!ring) return
    this.selectRing(ring.id)
  }

  clearSelection = (): void => {
    if (this.cancelArmedRemove()) return
    if (!this.state.selectedRingId && !this.state.selectedHitId) return
    this.state = { ...this.state, selectedRingId: null, selectedHitId: null }
  }

  /** Dismiss a pending Remove confirm without changing selection. */
  cancelArmedRemove = (): boolean => {
    if (!this.removeArmedId) return false
    this.removeArmedId = null
    return true
  }

  /** First click arms Remove; second click deletes. */
  requestRemoveSelectedRing = (): void => {
    if (this.state.rings.length <= 1 || !this.state.selectedRingId) return
    if (this.removeArmedId === this.state.selectedRingId) {
      this.removeSelectedRing()
      return
    }
    this.removeArmedId = this.state.selectedRingId
  }

  clearHitSelection = (): void => {
    if (!this.state.selectedHitId) return
    this.state = { ...this.state, selectedHitId: null }
  }

  toggleMute = (ringId: string): void => {
    this.updateRing(ringId, (current) => ({ ...current, muted: !current.muted }))
  }

  addRing = (sound: SoundKind): void => {
    if (this.state.rings.some((ring) => ring.sound === sound)) return
    const index = this.state.rings.length
    const ring = makeRingFromSound(sound, index, this.state.seed, this.meterFrame())
    const density = densityFromBusy(ring.busyAnchor, this.state.macros.intensity, ring.resolution)
    const aligned = reconcileDensity(
      {
        ...ring,
        density,
        distribution: this.state.macros.distribution,
        variation: this.state.macros.variation,
        swing: this.state.macros.swing,
      },
      ringSeed(this.state.seed, index),
      this.meterFrame(),
    )
    const rings = [...this.state.rings, aligned]
    const selection = sanitizeSelection(rings, aligned.id, null)
    this.state = { ...this.state, rings, ...selection }
  }

  updateRing = (ringId: string, updater: (ring: Ring) => Ring): void => {
    const rings = this.state.rings.map((ring) => (ring.id === ringId ? updater(ring) : ring))
    const selection = sanitizeSelection(rings, this.state.selectedRingId, this.state.selectedHitId)
    this.state = { ...this.state, rings, ...selection }
  }

  mutateSelectedHit = (updater: (hit: Hit) => Hit): void => {
    const ring = this.selectedRing()
    if (!ring || !this.state.selectedHitId) return
    const hitId = this.state.selectedHitId
    this.updateRing(ring.id, (current) => ({
      ...current,
      hits: current.hits.map((hit) => (hit.id === hitId ? updater(hit) : hit)),
    }))
  }

  addHitAt = (ringId: string, basePhase: number): void => {
    const ring = this.state.rings.find((candidate) => candidate.id === ringId)
    if (!ring) return
    const result = addManualHit(ring, basePhase, this.meterFrame())
    const rings = this.state.rings.map((candidate) =>
      candidate.id === ringId ? result.ring : candidate,
    )
    const selection = sanitizeSelection(rings, ringId, result.hit?.id ?? null)
    this.state = { ...this.state, rings, ...selection }
    this.audio.invalidateHorizon()
  }

  removeHitFromRing = (ringId: string, hitId: string): void => {
    this.updateRing(ringId, (ring) => removeHit(ring, hitId))
    if (this.state.selectedHitId === hitId) {
      this.state = { ...this.state, selectedHitId: null }
    }
    this.audio.invalidateHorizon()
  }

  /** Double-click a grid cell: add hit when empty, remove when filled. */
  toggleCellAt = (ringId: string, displayPhase: number): void => {
    const ring = this.state.rings.find((candidate) => candidate.id === ringId)
    if (!ring) return
    const step = subdivisionStepAt(ring, displayPhase)
    const existing = hitAtDisplayedStep(ring, step)
    if (existing) {
      this.removeHitFromRing(ringId, existing.id)
      return
    }
    const local = wrapPhase(step / ring.resolution - ring.rotation)
    const phase = ring.snap ? snapPhase(local, ring.resolution) : wrapPhase(displayPhase - ring.rotation)
    this.addHitAt(ringId, phase)
  }

  setHitVelocityById = (ringId: string, hitId: string, velocity: number): void => {
    const next = clamp(velocity, 0.05, 1)
    this.updateRing(ringId, (current) => ({
      ...current,
      hits: current.hits.map((hit) =>
        hit.id === hitId ? { ...hit, velocity: next, pinned: true, source: "manual" as const } : hit,
      ),
    }))
  }

  moveHit = (ringId: string, hitId: string, phase: number, pin: boolean): void => {
    this.updateRing(ringId, (current) => ({
      ...current,
      hits: current.hits.map((hit) =>
        hit.id === hitId
          ? {
              ...hit,
              phase,
              pinned: pin ? true : hit.pinned,
              source: pin ? "manual" : hit.source,
            }
          : hit,
      ),
    }))
    this.audio.invalidateHorizon()
  }

  finalizeHitDrag = (ringId: string): void => {
    this.updateRing(ringId, (current) => syncGrooveResiduals(current, this.meterFrame()))
    this.audio.invalidateHorizon()
  }

  // --- Object / ring / hit inspector knobs & actions (Session 6) ---

  applyGlobalIntensity = (value: number): void => {
    const next = clamp(value, 0.05, 1)
    const rings = applyGlobalIntensity(this.state.rings, next, this.state.seed, this.meterFrame())
    this.state = { ...this.state, rings, macros: { ...this.state.macros, intensity: next } }
  }

  applyGlobalDistribution = (grooveAmount: number): void => {
    const next = fromGrooveAmount(clamp(grooveAmount, 0, 1))
    const rings = applyGlobalDistribution(this.state.rings, next, this.state.seed, this.meterFrame())
    this.state = { ...this.state, rings, macros: { ...this.state.macros, distribution: next } }
  }

  applyGlobalRotation = (value: number): void => {
    const next = wrapPhase(value)
    const prev = this.state.macros.rotation
    let delta = next - prev
    if (delta > 0.5) delta -= 1
    if (delta < -0.5) delta += 1
    const rings = applyGlobalRotationDelta(this.state.rings, delta)
    this.state = { ...this.state, rings, macros: { ...this.state.macros, rotation: next } }
    this.audio.invalidateHorizon()
  }

  applyGlobalSwing = (value: number): void => {
    const next = clamp(value, -1, 1)
    const delta = next - this.state.macros.swing
    const rings = applyGlobalSwingDelta(this.state.rings, delta)
    this.state = { ...this.state, rings, macros: { ...this.state.macros, swing: next } }
    this.audio.invalidateHorizon()
  }

  applyGlobalVariation = (value: number): void => {
    const next = clamp(value, 0, 1)
    const rings = applyGlobalVariationAmount(this.state.rings, next)
    this.state = { ...this.state, rings, macros: { ...this.state.macros, variation: next } }
  }

  applyRingDensity = (value: number): void => {
    const ring = this.selectedRing()
    if (!ring) return
    const density = Math.round(value)
    this.updateRing(ring.id, (current) => {
      const next = reconcileDensity({ ...current, density }, this.state.seed, this.meterFrame())
      return {
        ...next,
        busyAnchor: busyAnchorFromDensity(next.density, this.state.macros.intensity, next.resolution),
      }
    })
  }

  applyRingDistribution = (grooveAmount: number): void => {
    const ring = this.selectedRing()
    if (!ring) return
    const next = fromGrooveAmount(clamp(grooveAmount, 0, 1))
    this.updateRing(ring.id, (current) =>
      morphDistribution({ ...current, distribution: next }, this.state.seed, this.meterFrame()),
    )
  }

  applyRingRotation = (value: number): void => {
    const ring = this.selectedRing()
    if (!ring) return
    const next = wrapPhase(value)
    this.updateRing(ring.id, (current) => ({ ...current, rotation: next }))
    this.audio.invalidateHorizon()
  }

  applyRingSwing = (value: number): void => {
    const ring = this.selectedRing()
    if (!ring) return
    const next = clamp(value, -1, 1)
    this.updateRing(ring.id, (current) => ({ ...current, swing: next }))
    this.audio.invalidateHorizon()
  }

  applyRingVariation = (value: number): void => {
    const ring = this.selectedRing()
    if (!ring) return
    const next = clamp(value, 0, 1)
    this.updateRing(ring.id, (current) => ({ ...current, variation: next }))
  }

  applyHitVelocity = (value: number): void => {
    const next = clamp(value, 0.05, 1)
    this.mutateSelectedHit((hit) => ({ ...hit, velocity: next, pinned: true }))
  }

  applyHitChance = (value: number): void => {
    const next = clamp(value, 0, 1)
    this.mutateSelectedHit((hit) => ({ ...hit, chance: next, pinned: true }))
  }

  mutateSelectedRing = (): void => {
    const ring = this.selectedRing()
    if (!ring || ring.variation <= 0) return
    this.updateRing(ring.id, (current) =>
      mutateRing(current, this.state.seed + (current.mutationNonce + 1) * 7919, this.meterFrame()),
    )
    this.audio.invalidateHorizon()
  }

  undoMutateSelectedRing = (): void => {
    const ring = this.selectedRing()
    if (!ring || !canUndoMutate(ring)) return
    this.updateRing(ring.id, (current) => undoMutate(current))
    this.audio.invalidateHorizon()
  }

  mutateAll = (): void => {
    if (this.state.macros.variation <= 0) return
    this.state = { ...this.state, rings: mutateAllRings(this.state.rings, this.state.seed, this.meterFrame()) }
    this.audio.invalidateHorizon()
  }

  undoMutateAll = (): void => {
    if (!canUndoMutateAll(this.state.rings)) return
    this.state = { ...this.state, rings: undoMutateAll(this.state.rings) }
    this.audio.invalidateHorizon()
  }

  clearRingOverrides = (): void => {
    const ring = this.selectedRing()
    if (!ring) return
    this.updateRing(ring.id, (current) => ({
      ...current,
      hits: current.hits.map((hit) => ({ ...hit, pinned: false, source: "generated" as const })),
    }))
  }

  setRingSnap = (snap: boolean): void => {
    const ring = this.selectedRing()
    if (!ring) return
    this.updateRing(ring.id, (current) => {
      const hits = snap
        ? current.hits.map((hit) => ({ ...hit, phase: snapPhase(hit.phase, current.resolution) }))
        : current.hits
      const next = { ...current, snap, hits }
      return snap ? syncGrooveResiduals(next, this.meterFrame()) : next
    })
  }

  setRingMeterOverride = (field: "beatsPerBar" | "subdivision", value: string): void => {
    const ring = this.selectedRing()
    if (!ring) return
    const frame = this.meterFrame()
    if (field === "beatsPerBar") {
      const nextValue = value === "inherit" ? null : Number(value)
      this.updateRing(ring.id, (current) =>
        setRingBeatsPerBar(current, nextValue, frame, this.state.seed),
      )
      return
    }
    const nextValue = value === "inherit" ? null : (Number(value) as Subdivision)
    this.updateRing(ring.id, (current) =>
      setRingSubdivision(current, nextValue, frame, this.state.seed),
    )
  }

  setHitEnabled = (enabled: boolean): void => {
    this.mutateSelectedHit((hit) => ({ ...hit, enabled, pinned: true }))
  }

  toggleHitPin = (): void => {
    this.mutateSelectedHit((hit) => ({
      ...hit,
      pinned: !hit.pinned,
      source: hit.pinned ? "generated" : hit.source,
    }))
  }

  removeSelectedHit = (): void => {
    const ring = this.selectedRing()
    if (!ring || !this.state.selectedHitId) return
    const hitId = this.state.selectedHitId
    this.updateRing(ring.id, (current) => removeHit(current, hitId))
    this.state = { ...this.state, selectedHitId: null }
  }

  removeSelectedRing = (): void => {
    if (this.state.rings.length <= 1 || !this.state.selectedRingId) return
    this.removeArmedId = null
    const rings = this.state.rings.filter((ring) => ring.id !== this.state.selectedRingId)
    const selection = sanitizeSelection(rings, this.state.selectedRingId, this.state.selectedHitId)
    this.state = { ...this.state, rings, ...selection }
  }
}

export function createProject(): ProjectController {
  return new ProjectController()
}

export const [getProject, setProject] = createContext<ProjectController>()
