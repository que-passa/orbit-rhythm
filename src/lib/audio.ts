import { deterministic01 } from "./prng"
import { displayedPhase } from "./generator"
import { DEFAULT_KIT_ID, kitById, sampleSounds, sampleUrl, type KitId } from "./kits"
import { cycleBeats, cycleDurationSeconds } from "./meter"
import type { OrbitHitFiredDetail, ProjectState, Ring, SoundKind } from "./types"

interface ScheduledKey {
  key: string
  cycle: number
}

interface TrackedSource {
  source: AudioScheduledSourceNode
  when: number
}

export class AudioEngine {
  private context: AudioContext | null = null
  private timer: number | null = null
  private startTime = 0
  private scheduled = new Map<string, ScheduledKey>()
  private trackedSources: TrackedSource[] = []
  private visualTimeouts = new Set<number>()
  private stateProvider: () => ProjectState
  private noiseBuffer: AudioBuffer | null = null
  private isRunning = false
  private lastCycleDuration = 2
  private loadedKitId: string | null = null
  private buffers = new Map<SoundKind, AudioBuffer>()
  private loadToken = 0

  constructor(stateProvider: () => ProjectState) {
    this.stateProvider = stateProvider
  }

  get running(): boolean {
    return this.isRunning
  }

  async play(): Promise<void> {
    if (this.isRunning) return
    if (!this.context) {
      this.context = new AudioContext()
      this.noiseBuffer = this.createNoiseBuffer(this.context)
    }
    await this.context.resume()
    await this.ensureKitLoaded(this.stateProvider().kitId)
    this.isRunning = true
    this.scheduled.clear()
    this.lastCycleDuration = this.cycleDuration(this.stateProvider())
    this.startTime = this.context.currentTime + 0.08
    this.timer = window.setInterval(() => this.schedulerTick(), 25)
    this.schedulerTick()
  }

  stop(): void {
    this.isRunning = false
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    this.scheduled.clear()
    this.silence(this.context?.currentTime ?? 0)
  }

  /** Load/switch kit buffers; audible on next scheduled hits. */
  async setKit(kitId: string): Promise<void> {
    await this.ensureKitLoaded(kitId)
    if (this.isRunning) this.invalidateHorizon()
  }

  /** Keep musical phase continuous after BPM / cycle-length edits. */
  resyncTransport(): void {
    if (!this.context || !this.isRunning) {
      this.lastCycleDuration = this.cycleDuration(this.stateProvider())
      return
    }
    const now = this.context.currentTime
    const elapsed = now - this.startTime
    const phase =
      elapsed < 0 ? 0 : ((elapsed / Math.max(0.0001, this.lastCycleDuration)) % 1 + 1) % 1
    const nextDuration = this.cycleDuration(this.stateProvider())
    this.silenceFuture(now)
    this.scheduled.clear()
    this.startTime = now - phase * nextDuration
    this.lastCycleDuration = nextDuration
    this.schedulerTick()
  }

  /** Drop already-queued notes so live edits (e.g. continuous rotate) are heard immediately. */
  invalidateHorizon(): void {
    if (!this.context || !this.isRunning) return
    const now = this.context.currentTime
    this.silenceFuture(now)
    this.scheduled.clear()
    this.schedulerTick()
  }

  getPhase(): number {
    if (!this.context || !this.isRunning) return 0
    const cycleDuration = this.cycleDuration(this.stateProvider())
    const elapsed = this.context.currentTime - this.startTime
    if (elapsed < 0) return 0
    return (elapsed / cycleDuration) % 1
  }

  private async ensureKitLoaded(kitId: string): Promise<void> {
    const kit = kitById(kitId)
    if (this.loadedKitId === kit.id && (kit.engine === "synth" || this.buffers.size > 0)) return
    if (!this.context) {
      this.context = new AudioContext()
      this.noiseBuffer = this.createNoiseBuffer(this.context)
    }
    const token = ++this.loadToken
    this.buffers.clear()
    this.loadedKitId = kit.id

    if (kit.engine === "synth") return

    const ctx = this.context
    const next = new Map<SoundKind, AudioBuffer>()
    await Promise.all(
      sampleSounds().map(async (sound) => {
        const url = sampleUrl(kit.id as KitId, sound)
        const response = await fetch(url)
        if (!response.ok) throw new Error(`Failed to load ${url}`)
        const data = await response.arrayBuffer()
        const buffer = await ctx.decodeAudioData(data.slice(0))
        next.set(sound, buffer)
      }),
    )
    if (token !== this.loadToken) return
    this.buffers = next
    this.loadedKitId = kit.id
  }

  private schedulerTick(): void {
    if (!this.context || !this.isRunning) return
    const ctx = this.context
    const state = this.stateProvider()
    const cycleDuration = this.cycleDuration(state)
    this.lastCycleDuration = cycleDuration
    const now = ctx.currentTime
    const horizon = now + 0.11
    const elapsed = now - this.startTime
    const currentCycle = Math.max(0, Math.floor(elapsed / cycleDuration))

    for (let cycleIndex = currentCycle; cycleIndex <= currentCycle + 1; cycleIndex += 1) {
      const cycleStart = this.startTime + cycleIndex * cycleDuration
      for (const ring of state.rings) {
        if (ring.muted) continue
        for (const hit of ring.hits) {
          const when = cycleStart + displayedPhase(ring, hit, cycleBeats(state)) * cycleDuration
          if (when < now + 0.005 || when > horizon) continue
          const key = `${cycleIndex}:${ring.id}:${hit.id}`
          if (this.scheduled.has(key)) continue
          this.scheduled.set(key, { key, cycle: cycleIndex })
          if (hit.enabled && this.shouldFire(state, ring, hit.id, hit.chance, cycleIndex)) {
            this.trigger(ring.sound, when, hit.velocity)
            const delayMs = Math.max(0, (when - ctx.currentTime) * 1000)
            const timeoutId = window.setTimeout(() => {
              this.visualTimeouts.delete(timeoutId)
              window.dispatchEvent(
                new CustomEvent<OrbitHitFiredDetail>("orbit-hit-fired", {
                  detail: { ringId: ring.id, hitId: hit.id, when },
                }),
              )
            }, delayMs)
            this.visualTimeouts.add(timeoutId)
          }
        }
      }
    }

    for (const [key, record] of this.scheduled) {
      if (record.cycle < currentCycle - 2) this.scheduled.delete(key)
    }
    this.pruneTracked(now)
  }

  private shouldFire(
    state: ProjectState,
    ring: Ring,
    hitId: string,
    chance: number,
    cycleIndex: number,
  ): boolean {
    if (chance <= 0) return false
    if (chance >= 1) return true
    if (state.probabilityMode === "random") return Math.random() < chance
    return deterministic01(state.seed, ring.id, hitId, cycleIndex) < chance
  }

  private cycleDuration(state: ProjectState): number {
    return cycleDurationSeconds(state.bpm, state)
  }

  private silence(at: number): void {
    for (const timeoutId of this.visualTimeouts) window.clearTimeout(timeoutId)
    this.visualTimeouts.clear()
    for (const tracked of this.trackedSources) {
      try {
        tracked.source.stop(at)
      } catch {
        /* already stopped */
      }
    }
    this.trackedSources = []
  }

  private silenceFuture(at: number): void {
    const kept: TrackedSource[] = []
    for (const tracked of this.trackedSources) {
      if (tracked.when > at + 0.001) {
        try {
          tracked.source.stop(at)
        } catch {
          /* already stopped */
        }
      } else {
        kept.push(tracked)
      }
    }
    this.trackedSources = kept
  }

  private pruneTracked(now: number): void {
    this.trackedSources = this.trackedSources.filter((tracked) => tracked.when > now - 1)
  }

  private track(source: AudioScheduledSourceNode, when: number): void {
    this.trackedSources.push({ source, when })
    source.addEventListener("ended", () => {
      this.trackedSources = this.trackedSources.filter((tracked) => tracked.source !== source)
    })
  }

  private trigger(sound: SoundKind, when: number, velocity: number): void {
    if (!this.context) return
    const kit = kitById(this.stateProvider().kitId || DEFAULT_KIT_ID)
    if (kit.engine === "samples") {
      const buffer = this.buffers.get(sound)
      if (buffer) {
        this.playBuffer(buffer, when, velocity)
        return
      }
    }
    switch (sound) {
      case "kick":
        this.kick(when, velocity)
        break
      case "snare":
        this.snare(when, velocity)
        break
      case "hat":
        this.hat(when, velocity)
        break
      case "clap":
        this.clap(when, velocity)
        break
      case "tom":
        this.tom(when, velocity)
        break
      case "rim":
        this.rim(when, velocity)
        break
    }
  }

  private playBuffer(buffer: AudioBuffer, when: number, velocity: number): void {
    const ctx = this.context!
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const gain = ctx.createGain()
    const level = Math.max(0.001, velocity * 0.75)
    gain.gain.setValueAtTime(level, when)
    source.connect(gain).connect(ctx.destination)
    source.start(when)
    this.track(source, when)
  }

  private kick(when: number, velocity: number): void {
    const ctx = this.context!
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(140, when)
    osc.frequency.exponentialRampToValueAtTime(45, when + 0.13)
    gain.gain.setValueAtTime(Math.max(0.001, velocity * 0.95), when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.28)
    osc.connect(gain).connect(ctx.destination)
    osc.start(when)
    osc.stop(when + 0.3)
    this.track(osc, when)
  }

  private snare(when: number, velocity: number): void {
    const ctx = this.context!
    const noise = ctx.createBufferSource()
    noise.buffer = this.noiseBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = "highpass"
    filter.frequency.value = 1200
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(Math.max(0.001, velocity * 0.65), when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.16)
    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start(when)
    noise.stop(when + 0.18)
    this.track(noise, when)

    const body = ctx.createOscillator()
    const bodyGain = ctx.createGain()
    body.type = "triangle"
    body.frequency.value = 180
    bodyGain.gain.setValueAtTime(Math.max(0.001, velocity * 0.22), when)
    bodyGain.gain.exponentialRampToValueAtTime(0.001, when + 0.1)
    body.connect(bodyGain).connect(ctx.destination)
    body.start(when)
    body.stop(when + 0.11)
    this.track(body, when)
  }

  private hat(when: number, velocity: number): void {
    const ctx = this.context!
    const noise = ctx.createBufferSource()
    noise.buffer = this.noiseBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = "highpass"
    filter.frequency.value = 6500
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(Math.max(0.001, velocity * 0.35), when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.055)
    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start(when)
    noise.stop(when + 0.06)
    this.track(noise, when)
  }

  private clap(when: number, velocity: number): void {
    for (let i = 0; i < 3; i += 1) {
      this.noiseBurst(when + i * 0.018, 0.045, 1500, velocity * 0.42)
    }
  }

  private tom(when: number, velocity: number): void {
    const ctx = this.context!
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(150, when)
    osc.frequency.exponentialRampToValueAtTime(95, when + 0.18)
    gain.gain.setValueAtTime(Math.max(0.001, velocity * 0.55), when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.24)
    osc.connect(gain).connect(ctx.destination)
    osc.start(when)
    osc.stop(when + 0.25)
    this.track(osc, when)
  }

  private rim(when: number, velocity: number): void {
    const ctx = this.context!
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "square"
    osc.frequency.value = 820
    gain.gain.setValueAtTime(Math.max(0.001, velocity * 0.2), when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.035)
    osc.connect(gain).connect(ctx.destination)
    osc.start(when)
    osc.stop(when + 0.04)
    this.track(osc, when)
  }

  private noiseBurst(when: number, duration: number, highpass: number, velocity: number): void {
    const ctx = this.context!
    const noise = ctx.createBufferSource()
    noise.buffer = this.noiseBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = "highpass"
    filter.frequency.value = highpass
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(Math.max(0.001, velocity), when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration)
    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start(when)
    noise.stop(when + duration + 0.01)
    this.track(noise, when)
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
    return buffer
  }
}
