import { rateFor } from './pace'
import { sentenceRanges, speechText, trimRange } from './sentences'
import { pickVoice } from './voices'

export { rateFor } from './pace'
export { sentenceAt, sentenceRanges, skipSentence, speechText, trimRange, type TextRange } from './sentences'
export { describeVoice, pickVoice, rankVoices, type VoiceInfo } from './voices'

export type Tracking = 'word' | 'sentence'

/** Positions are offsets into the text passed to speak(). */
export type NarrationCallbacks = {
  /** The word being spoken, from the voice's word boundary events. */
  onWord: (start: number, end: number) => void
  /** The sentence, or part of a long sentence, that the voice just started. */
  onSentence?: (start: number, end: number) => void
  /** 'sentence' when a sentence plays for a while with no word timing, 'word' as soon as timing arrives. */
  onTracking: (tracking: Tracking) => void
  /** A sentence is over and a pause has begun. The next one starts at `next`, which is where reading resumes if it stops now. */
  onRest?: (next: number) => void
  onEnd: () => void
  onError: (message: string) => void
  /** Something outside this page, such as another tab or the system, cut the voice off. */
  onInterrupted?: () => void
}

/** How long a sentence may play without a word boundary before the reader follows sentences instead. */
const WORD_TIMING_WAIT = 1200

/**
 * How long a sentence may wait to start before reading stops with a message. Some browsers drop a speak() that
 * follows a cancel() and say nothing, so without this reading would hang with no sound and no message.
 */
export const START_WAIT = 6000

/**
 * The pauses to leave after a part of a long sentence, after a sentence, and after a passage, in milliseconds at
 * normal speed. A voice makes these pauses itself when it reads sentences together: Samantha leaves about 350 ms
 * between two sentences. Speaking one sentence at a time loses them, and without them fast speech runs together.
 */
export const PAUSE = { part: 120, sentence: 250, passage: 500 }

/** A pause at `speed`. It shortens more slowly than the speech does, because fast speech needs its pauses most. */
export const pauseAt = (ms: number, speed: number) => Math.round(ms / Math.sqrt(speed))

const ENDS_SENTENCE = /[.!?…]["”’')\]]*$/

/** A hidden page's timers run late, so there the next sentence follows at once. */
export const visible = () => typeof document !== 'undefined' && document.visibilityState === 'visible'

/** Length of the word that starts `rest`, for voices that leave charLength empty. */
function wordLength(rest: string) {
  const word = /^[^\s\u2014\u2013|]+/.exec(rest)?.[0] ?? ''
  return (word.replace(/[.,;:!?…]+[”’"')\]]*$/, '') || word).length || 1
}

/** Speaks one sentence per utterance and reports positions from real voice events. Never invents word timings. */
export class WebSpeechNarrator {
  private generation = 0
  private utterance: SpeechSynthesisUtterance | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  /** The pause running before the next sentence. */
  private gap: ReturnType<typeof setTimeout> | null = null
  /** True while onEnd runs. A passage spoken from inside it follows straight on from the last, after a passage's pause. */
  private ending = false
  /** Word or sentence tracking. A voice keeps its timing from one passage to the next, so this lasts until the voice changes. */
  private tracking: Tracking | null = null
  private voiceURI: string | null = null

  static supported() {
    return typeof window !== 'undefined' && typeof window.speechSynthesis?.speak === 'function' && typeof window.SpeechSynthesisUtterance === 'function'
  }

  /**
   * Asks the browser for its voices ahead of the first Listen. A browser loads the list only once it is asked, and
   * until the list arrives the device's default voice reads in place of the one chosen.
   */
  static warm() {
    if (WebSpeechNarrator.supported()) window.speechSynthesis.getVoices()
  }

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
  }

  /** Retires the current utterance, so none of its events reach the callbacks. */
  private halt() {
    this.generation++
    this.clearTimer()
    if (this.gap) clearTimeout(this.gap)
    this.gap = null
    this.utterance = null
  }

  /** Runs `then` after a pause, or at once on a hidden page. */
  private pause(ms: number, then: () => void) {
    if (!visible()) { then(); return }
    this.gap = setTimeout(() => { this.gap = null; then() }, ms)
  }

  stop() {
    this.halt()
    if (WebSpeechNarrator.supported()) window.speechSynthesis.cancel()
  }

  /** `speed` is a multiple of the voice's normal pace: 2 is twice as fast. */
  speak(text: string, speed: number, voiceURI: string, callbacks: NarrationCallbacks) {
    const follows = this.ending
    this.stop()
    if (!WebSpeechNarrator.supported()) {
      callbacks.onError('Read-aloud is unavailable in this browser. You can still read and reflect at your own pace.')
      return
    }
    const generation = this.generation
    const chunks = sentenceRanges(text).map((range) => trimRange(text, range)).filter((range) => range.end > range.start)
    const pick = () => pickVoice(window.speechSynthesis.getVoices(), voiceURI)
    let voice = pick()
    if (voiceURI !== this.voiceURI) {
      this.voiceURI = voiceURI
      this.tracking = null
    }
    const track = (next: Tracking) => {
      if (this.tracking === next) return
      this.tracking = next
      callbacks.onTracking(next)
    }
    const run = (index: number) => {
      if (generation !== this.generation) return
      const chunk = chunks[index]
      if (!chunk) {
        this.utterance = null
        this.ending = true
        try { callbacks.onEnd() } finally { this.ending = false }
        return
      }
      // Same-length text, so boundary charIndex values stay aligned with the original.
      const utterance = new SpeechSynthesisUtterance(speechText(text.slice(chunk.start, chunk.end)))
      this.utterance = utterance // Retain a strong reference until the voice finishes.
      const live = () => generation === this.generation && this.utterance === utterance
      let timed = false
      let started = false
      // The list of voices can arrive after reading has begun. The chosen voice then takes over at the next sentence.
      voice ??= pick()
      utterance.lang = (voice?.lang || 'en-US').replace('_', '-')
      if (voice) utterance.voice = voice
      // Browsers disagree on what a rate means, so the speed is converted for this one.
      utterance.rate = rateFor(speed, voice)
      utterance.onstart = () => {
        if (!live()) return
        started = true
        this.clearTimer()
        if (!timed) this.timer = setTimeout(() => { if (live() && !timed) track('sentence') }, WORD_TIMING_WAIT)
        callbacks.onSentence?.(chunk.start, chunk.end)
      }
      utterance.onboundary = (event) => {
        const start = chunk.start + event.charIndex
        if (!live() || event.name !== 'word' || !(start >= chunk.start && start < chunk.end)) return
        timed = true
        this.clearTimer()
        track('word')
        const length = event.charLength > 0 ? event.charLength : wordLength(text.slice(start, chunk.end))
        if (live()) callbacks.onWord(start, Math.min(chunk.end, start + length))
      }
      utterance.onend = () => {
        if (!live()) return
        this.clearTimer()
        if (index + 1 >= chunks.length) { run(index + 1); return }
        callbacks.onRest?.(chunks[index + 1].start)
        if (!live()) return
        const whole = ENDS_SENTENCE.test(text.slice(chunk.start, chunk.end))
        this.pause(pauseAt(whole ? PAUSE.sentence : PAUSE.part, speed), () => run(index + 1))
      }
      utterance.onerror = (event) => {
        if (!live()) return
        // This page cancels only through stop(), which retires the utterance first. A live one was cut off from outside,
        // so reading ends here without canceling the speech that took over.
        if (event.error === 'canceled' || event.error === 'interrupted') {
          this.halt()
          callbacks.onInterrupted?.()
          return
        }
        this.stop()
        callbacks.onError('This voice could not start. Try another voice in reading settings, then press play.')
      }
      const watchdog = () => {
        if (live() && !started) { this.stop(); callbacks.onError('This voice did not start. Try another voice in Settings, then press play.') }
      }
      try { window.speechSynthesis.speak(utterance); setTimeout(watchdog, START_WAIT) }
      catch { this.stop(); callbacks.onError('Read-aloud could not start. Try another voice or continue reading silently.') }
    }
    if (follows) this.pause(pauseAt(PAUSE.passage, speed), () => run(0))
    else run(0)
  }
}
