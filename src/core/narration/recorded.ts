import manifest from './recordings.json'
import { sentenceRanges, trimRange } from './sentences'
import { PAUSE, pauseAt, visible, type NarrationCallbacks } from './web-speech'

/** A recorded voice is saved in preferences with this before its id, so it can never be mistaken for a device voice. */
export const RECORDED = 'recorded:'

export type RecordedVoice = { id: string; uri: string; name: string; sections: string[] }

/**
 * The voices recorded ahead of time and the sections each one reads. They are made by a voice model, with the time
 * of every word, so the speed is a clean stretch of the recording on every device. `scripts/narration/generate.py`
 * writes the list.
 */
export const recordedVoices: RecordedVoice[] = Object.entries(manifest.voices as Record<string, { name: string; sections: Record<string, unknown> }>)
  .map(([id, voice]) => ({ id, uri: RECORDED + id, name: voice.name, sections: Object.keys(voice.sections) }))

/**
 * The recorded voice that reads a section. Automatic (an empty voiceURI) takes the first voice that has the section,
 * and a recorded voice that lacks it gives way to one that has it. A device voice the reader chose reads everything.
 */
export function recordedVoiceFor(voiceURI: string, sectionId: string, voices = recordedVoices): RecordedVoice | undefined {
  if (voiceURI && !voiceURI.startsWith(RECORDED)) return undefined
  const has = voices.filter((voice) => voice.sections.includes(sectionId))
  return has.find((voice) => voice.uri === voiceURI) ?? has[0]
}

/** A passage's word times: start, end, milliseconds in, milliseconds out, for each word in turn. Offsets are into the block's text. */
export type BlockTimings = { hash: string; ms: number; words: number[] }
export type SectionTimings = { voice: string; section: string; blocks: Record<string, BlockTimings> }
export type Word = { start: number; end: number; t0: number; t1: number }

export function wordsOf({ words }: BlockTimings): Word[] {
  const out: Word[] = []
  for (let i = 0; i + 3 < words.length; i += 4) out.push({ start: words[i], end: words[i + 1], t0: words[i + 2], t1: words[i + 3] })
  return out
}

/** The word being spoken at `ms`: the last one that has begun, or -1 before the first. */
export function wordAt(words: Word[], ms: number) {
  let low = 0, high = words.length - 1, found = -1
  while (low <= high) {
    const mid = (low + high) >> 1
    if (words[mid].t0 <= ms) { found = mid; low = mid + 1 } else high = mid - 1
  }
  return found
}

/**
 * Where to play a stretch of a passage, from offset `from` to `end` of its text: the first and last word in it, the
 * time to start at, and the time to stop at. A stretch that runs to the passage's end plays the recording out.
 */
export function stretch(words: Word[], from: number, end: number, length: number) {
  const first = Math.max(0, words.findIndex((word) => word.end > from))
  let last = words.length - 1
  while (last > first && words[last].start >= end) last--
  const whole = end >= length || last === words.length - 1
  return {
    first, last,
    // A little before the word, so its first sound is not clipped.
    seek: first === 0 ? 0 : Math.max(0, words[first].t0 - 60),
    stop: whole ? Infinity : Math.min(words[last + 1].t0 - 40, words[last].t1 + 350),
  }
}

/** The parts of an audio element the narrator uses. */
export type Player = {
  src: string; currentTime: number; playbackRate: number; defaultPlaybackRate: number; muted: boolean
  readonly ended: boolean; readonly readyState: number
  play(): Promise<void>; pause(): void
  addEventListener(type: string, listener: () => void): void
  removeEventListener(type: string, listener: () => void): void
}

export type RecordedDeps = {
  player: () => Player
  timings: (voice: string, sectionId: string) => Promise<SectionTimings>
  frame: (run: () => void) => number
  cancelFrame: (id: number) => void
}

const browser: RecordedDeps = {
  player: () => {
    const audio = new Audio()
    audio.preload = 'auto'
    // Speed changes the pace and leaves the pitch alone. That is the default, and older Safari wants its own name for it.
    Object.assign(audio, { preservesPitch: true, webkitPreservesPitch: true })
    return audio
  },
  timings: async (voice, sectionId) => {
    const response = await fetch(`/narration/${voice}/${sectionId}.json`)
    if (!response.ok) throw new Error(`no word times for ${voice}/${sectionId}`)
    return response.json() as Promise<SectionTimings>
  },
  frame: (run) => requestAnimationFrame(run),
  cancelFrame: (id) => cancelAnimationFrame(id),
}

export type Source = { voice: string; sectionId: string; blockId: string; text: string; from: number; end: number }
export type RecordedCallbacks = NarrationCallbacks & {
  /** The recording or its word times could not be had, and nothing was said. */
  onUnavailable: () => void
}

export const soundUrl = (voice: string, name: string) => `/narration/${voice}/${name}.m4a`

/** How long a recording may take to begin before a device voice reads the passage in its place. */
const START_WAIT = 6000

/**
 * Plays a passage's recording and reports the word being spoken from the recording's own word times. Positions are
 * offsets from `from`, as the device narrator reports them from the start of the text it is given.
 */
export class RecordedNarrator {
  private generation = 0
  private player: Player | null = null
  private frame = 0
  private gap: ReturnType<typeof setTimeout> | null = null
  private unlisten: (() => void) | null = null
  /** True while onEnd runs. A passage spoken from inside it follows straight on from the last, after a passage's pause. */
  private ending = false
  private loading = new Map<string, Promise<SectionTimings>>()
  private ready = new Map<string, SectionTimings>()
  private deps: RecordedDeps

  constructor(deps: Partial<RecordedDeps> = {}) {
    this.deps = { ...browser, ...deps }
  }

  static supported() {
    return typeof window !== 'undefined' && typeof window.Audio === 'function'
  }

  /** Fetches a section's word times ahead of Listen, so the first press can start at the right word at once. */
  prepare(voice: string, sectionId: string) {
    this.load(voice, sectionId).catch(() => {})
  }

  private load(voice: string, sectionId: string) {
    const key = `${voice}/${sectionId}`
    let loading = this.loading.get(key)
    if (!loading) {
      loading = this.deps.timings(voice, sectionId).then((timings) => { this.ready.set(key, timings); return timings })
      // A failed fetch is tried again at the next Listen.
      loading.catch(() => this.loading.delete(key))
      this.loading.set(key, loading)
    }
    return loading
  }

  private halt() {
    this.generation++
    if (this.gap) clearTimeout(this.gap)
    this.gap = null
    if (this.frame) this.deps.cancelFrame(this.frame)
    this.frame = 0
    this.unlisten?.()
    this.unlisten = null
  }

  stop() {
    this.halt()
    this.player?.pause()
  }

  speak(source: Source, speed: number, callbacks: RecordedCallbacks) {
    const follows = this.ending
    this.stop()
    const generation = this.generation
    const live = () => generation === this.generation
    const { text, from, end } = source
    const slice = text.slice(from, end)
    const sentences = sentenceRanges(slice).map((range) => trimRange(slice, range))
    const sentenceOf = (offset: number) => sentences.findIndex((range, i) => offset < range.end || i === sentences.length - 1)
    let words: Word[] = []
    let range = { first: 0, last: -1, seek: 0, stop: Infinity }
    let sounding = false
    let word = -1, sentence = -1, rested = -1

    const fail = () => {
      if (!live()) return
      this.stop()
      callbacks.onUnavailable()
    }
    const finish = () => {
      if (!live()) return
      this.stop()
      this.ending = true
      try { callbacks.onEnd() } finally { this.ending = false }
    }
    const tick = () => {
      if (!live() || !sounding) return
      const ms = player.currentTime * 1000
      if (ms >= range.stop) { finish(); return }
      const index = Math.min(range.last, Math.max(range.first, wordAt(words, ms)))
      const now = words[index]
      if (index !== word) {
        word = index
        const at = sentenceOf(Math.max(0, now.start - from))
        if (at !== sentence) {
          sentence = at
          callbacks.onSentence?.(sentences[at].start, sentences[at].end)
          if (!live()) return
        }
        callbacks.onWord(Math.max(0, now.start - from), Math.min(slice.length, now.end - from))
        return
      }
      // In the quiet after a sentence's last word, the place moves on to the next sentence.
      const next = words[index + 1]
      if (rested !== index && index < range.last && ms > now.t1 + 100 && sentenceOf(next.start - from) !== sentence) {
        rested = index
        callbacks.onRest?.(next.start - from)
      }
    }
    const loop = () => {
      tick()
      if (live()) this.frame = this.deps.frame(loop)
    }
    const arm = (block: BlockTimings) => {
      words = wordsOf(block)
      range = stretch(words, from, end, text.trimEnd().length)
    }
    // The slow way in, for a press that comes before the word times have loaded: the recording has been playing with
    // its sound off, and now moves to the right word. Safari keeps a new position only once it knows the length.
    const sound = () => {
      const go = () => {
        if (!live()) return
        player.currentTime = range.seek / 1000
        player.muted = false
        sounding = true
        callbacks.onTracking('word')
        tick()
      }
      if (player.readyState >= 1) go()
      else {
        const once = () => { player.removeEventListener('loadedmetadata', once); go() }
        player.addEventListener('loadedmetadata', once)
      }
    }

    const player = (this.player ??= this.deps.player())
    const start = () => {
      if (!live()) return
      const onEnded = () => finish()
      // A pause this narrator did not ask for came from outside: the lock screen, headphones, or another app.
      const onPause = () => { if (live() && sounding && !player.ended) { this.halt(); callbacks.onInterrupted?.() } }
      const listeners: [string, () => void][] = [['ended', onEnded], ['error', fail], ['pause', onPause], ['timeupdate', tick]]
      for (const [type, listener] of listeners) player.addEventListener(type, listener)
      this.unlisten = () => { for (const [type, listener] of listeners) player.removeEventListener(type, listener) }

      const known = this.ready.get(`${source.voice}/${source.sectionId}`)?.blocks[source.blockId]
      if (known) arm(known)
      // With the word times in hand, the address itself says where to start, so the first sound heard is the right word.
      player.src = soundUrl(source.voice, source.blockId) + (known && range.seek > 0 ? `#t=${(range.seek / 1000).toFixed(3)}` : '')
      // A new recording starts at the default rate, so both are set.
      player.defaultPlaybackRate = speed
      player.playbackRate = speed
      player.muted = !known
      // Play is called now, inside the press that asked for it, which phones require.
      player.play().catch((error: unknown) => { if ((error as { name?: string })?.name !== 'AbortError') fail() })
      this.frame = this.deps.frame(loop)
      // A recording that never begins, with no error to say why, must not leave the reader in silence. It has begun
      // if its position moves in the last second and a half of the wait.
      this.gap = setTimeout(() => {
        const mark = player.currentTime
        this.gap = setTimeout(() => { this.gap = null; if (live() && player.currentTime === mark) fail() }, 1500)
      }, START_WAIT - 1500)
      if (known) {
        sounding = true
        callbacks.onTracking('word')
        return
      }
      this.load(source.voice, source.sectionId).then((timings) => {
        if (!live()) return
        const block = timings.blocks[source.blockId]
        if (!block) { fail(); return }
        arm(block)
        sound()
      }, fail)
    }
    if (follows && visible()) this.gap = setTimeout(() => { this.gap = null; start() }, pauseAt(PAUSE.passage, speed))
    else start()
  }
}
