import { RECORDED, RecordedNarrator, recordedVoiceFor } from './recorded'
import { WebSpeechNarrator, type NarrationCallbacks } from './web-speech'

/** A stretch of a passage to read aloud: the block's whole text, and the offsets to read from and to. */
export type Passage = { sectionId: string; blockId: string; text: string; from: number; end: number }

export type ReadingCallbacks = NarrationCallbacks & {
  /** The recording could not be had, and a device voice is reading in its place. */
  onFallback?: () => void
}

/**
 * Reads a passage with a recorded voice where the section has one, and with a device voice everywhere else.
 * Positions reach the callbacks as offsets from `passage.from`, whichever voice reads.
 */
export class Narration {
  constructor(private speech = new WebSpeechNarrator(), private recorded = new RecordedNarrator()) {}

  /** Gets ready ahead of the first Listen: the device's voices, and the word times of this section's recording. */
  prepare(voiceURI: string, sectionId: string) {
    WebSpeechNarrator.warm()
    const voice = RecordedNarrator.supported() ? recordedVoiceFor(voiceURI, sectionId) : undefined
    if (voice) this.recorded.prepare(voice.id, sectionId)
  }

  stop() {
    this.speech.stop()
    this.recorded.stop()
  }

  speak(passage: Passage, speed: number, voiceURI: string, callbacks: ReadingCallbacks) {
    const voice = RecordedNarrator.supported() ? recordedVoiceFor(voiceURI, passage.sectionId) : undefined
    // A recorded voice has no device voice of its own, so where it has no recording the best device voice reads.
    const device = () => this.speech.speak(passage.text.slice(passage.from, passage.end), speed, voiceURI.startsWith(RECORDED) ? '' : voiceURI, callbacks)
    if (!voice) {
      this.recorded.stop()
      device()
      return
    }
    // A recording is fetched as it plays. With no connection there is no use waiting for one.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.recorded.stop()
      callbacks.onFallback?.()
      device()
      return
    }
    this.speech.stop()
    this.recorded.speak({ voice: voice.id, ...passage }, speed, {
      ...callbacks,
      onUnavailable: () => {
        callbacks.onFallback?.()
        device()
      },
    })
  }
}
