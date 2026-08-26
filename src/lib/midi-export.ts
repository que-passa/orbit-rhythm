import { Midi } from "@tonejs/midi"
import { captureCycleDuration, type CapturedCycle } from "./capture"

/** Percussion channel (MIDI 10, 0-indexed 9). */
const DRUM_CHANNEL = 9
const NOTE_DURATION = 0.08

/**
 * Encode one captured cycle as a Standard MIDI File (GM drums).
 * `@tonejs/midi` stays in this adapter — not in the generator.
 */
export function encodeMidi(cycle: CapturedCycle): Uint8Array {
  const midi = new Midi()
  midi.header.name = "Orbit cycle"
  midi.header.tempos = [{ ticks: 0, bpm: cycle.bpm }]
  midi.header.timeSignatures = [
    { ticks: 0, timeSignature: [cycle.beatsPerBar, 4], measures: 0 },
  ]
  midi.header.update()
  const track = midi.addTrack()
  track.name = "Drums"
  track.channel = DRUM_CHANNEL
  const duration = captureCycleDuration(cycle)
  for (const hit of cycle.hits) {
    track.addNote({
      midi: hit.midiNote,
      time: hit.phase * duration,
      duration: NOTE_DURATION,
      velocity: Math.max(1 / 127, Math.min(1, hit.velocity)),
    })
  }
  return midi.toArray()
}

/** Copy into a standalone ArrayBuffer so Blob typing accepts the payload. */
export function midiBlob(bytes: Uint8Array): Blob {
  const copy = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(copy).set(bytes)
  return new Blob([copy], { type: "audio/midi" })
}
