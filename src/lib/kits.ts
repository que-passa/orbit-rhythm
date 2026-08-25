import type { SoundKind } from "./types"

/** Global drum kit used for all rings' SoundKind roles. */
export type KitId =
  | "orbit-synth"
  | "fischer-808"
  | "linn-lm2"
  | "tr-505"
  | "mrk-2"
  | "pearl-master"

export interface KitDefinition {
  id: KitId
  label: string
  /** Synth uses Web Audio oscillators; samples load WAVs from /kits/<id>/. */
  engine: "synth" | "samples"
}

export const KITS: KitDefinition[] = [
  { id: "orbit-synth", label: "Orbit Synth", engine: "synth" },
  { id: "fischer-808", label: "Fischer 808", engine: "samples" },
  { id: "linn-lm2", label: "LinnDrum LM-2", engine: "samples" },
  { id: "tr-505", label: "TR-505", engine: "samples" },
  { id: "mrk-2", label: "Maestro MRK-2", engine: "samples" },
  { id: "pearl-master", label: "Pearl Master", engine: "samples" },
]

export const DEFAULT_KIT_ID: KitId = "orbit-synth"

const SOUND_FILES: SoundKind[] = ["kick", "snare", "hat", "clap", "tom", "rim"]

export function kitById(id: string): KitDefinition {
  return KITS.find((kit) => kit.id === id) ?? KITS[0]
}

export function kitIndex(id: string): number {
  const index = KITS.findIndex((kit) => kit.id === id)
  return index >= 0 ? index : 0
}

export function adjacentKitId(id: string, delta: -1 | 1): KitId {
  const index = kitIndex(id)
  const next = (index + delta + KITS.length) % KITS.length
  return KITS[next].id
}

export function sampleUrl(kitId: KitId, sound: SoundKind): string {
  const base = import.meta.env.BASE_URL
  return `${base}kits/${kitId}/${sound}.wav`
}

export function sampleSounds(): SoundKind[] {
  return SOUND_FILES
}
