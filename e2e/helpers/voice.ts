import type { Page } from '@playwright/test'
import { engineRate, paceOf } from '../../src/core/narration/pace'

type Voice = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'voiceURI' | 'localService' | 'default'>

export type VoiceRecord = {
  text: string
  rate: number
  voiceURI: string | null
  started: boolean
  ended: boolean
  canceled: boolean
}

type VoiceHarness = {
  history: () => VoiceRecord[]
  start: (index?: number) => void
  word: (start: number, length: number, index?: number) => void
  end: (index?: number) => void
  fail: (error: string, index?: number) => void
  setVoices: (voices: Voice[]) => void
  cancelCount: () => number
  voicesListed: () => boolean
  pauses: () => number[]
  passPauses: () => void
}

type TestWindow = Window & { __readerVoice: VoiceHarness }

/**
 * Controlled browser voice events for integration checks. Call before navigation. With `lazy`, the voices load the
 * way Safari's engine loads them: nothing is listed until the page first asks, and the list arrives a moment later.
 */
export async function installVoiceHarness(page: Page, options: { autoStart?: boolean; voices?: Voice[]; lazy?: boolean } = {}) {
  await page.addInitScript(({ autoStart, initialVoices, lazy }) => {
    type Record = { utterance: SpeechSynthesisUtterance; started: boolean; ended: boolean; canceled: boolean }
    const records: Record[] = []
    let voices = initialVoices
    let asked = !lazy
    let listed = !lazy
    let current: number | null = null
    let cancellations = 0
    let paused = false

    // The reader leaves a pause before the next sentence or passage. A timer set while an utterance's end is being
    // handled is one of those pauses. It runs when its time comes, or at once when a test lets the pauses pass.
    type Pause = { id: number; ms: number; done: boolean; run: () => void }
    const pauses: Pause[] = []
    let ending = false
    const setTimer = window.setTimeout.bind(window)
    const clearTimer = window.clearTimeout.bind(window)
    window.setTimeout = ((handler: TimerHandler, ms?: number, ...args: unknown[]) => {
      if (!ending || typeof handler !== 'function') return setTimer(handler, ms, ...args)
      const pause: Pause = { id: 0, ms: ms ?? 0, done: false, run: () => {
        if (pause.done) return
        pause.done = true
        clearTimer(pause.id)
        handler(...args)
      } }
      pause.id = setTimer(pause.run, ms)
      pauses.push(pause)
      return pause.id
    }) as typeof window.setTimeout
    window.clearTimeout = ((id?: number) => {
      const pause = pauses.find((each) => each.id === id)
      if (pause) pause.done = true
      clearTimer(id)
    }) as typeof window.clearTimeout

    // A test utterance accepts fixture voice objects and exposes standard event hooks.
    class TestUtterance extends EventTarget {
      text: string
      lang = ''
      rate = 1
      pitch = 1
      volume = 1
      voice: SpeechSynthesisVoice | null = null
      onstart: SpeechSynthesisUtterance['onstart'] = null
      onend: SpeechSynthesisUtterance['onend'] = null
      onboundary: SpeechSynthesisUtterance['onboundary'] = null
      onerror: SpeechSynthesisUtterance['onerror'] = null
      onpause: SpeechSynthesisUtterance['onpause'] = null
      onresume: SpeechSynthesisUtterance['onresume'] = null
      onmark: SpeechSynthesisUtterance['onmark'] = null
      constructor(text = '') { super(); this.text = text }
    }

    const recordAt = (index = records.length - 1) => {
      const record = records[index]
      if (!record) throw new Error(`No voice utterance at index ${index}`)
      return record
    }

    const emit = (type: 'start' | 'end' | 'boundary', record: Record, values: Partial<SpeechSynthesisEvent> = {}) => {
      const event = Object.assign(new Event(type), {
        utterance: record.utterance, name: '', charIndex: 0, charLength: 0, elapsedTime: 0, ...values,
      }) as SpeechSynthesisEvent
      ending = type === 'end'
      try {
        record.utterance[`on${type}`]?.call(record.utterance, event)
        record.utterance.dispatchEvent(event)
      } finally { ending = false }
    }

    const harness: VoiceHarness = {
      history: () => records.map(({ utterance, ...status }) => ({
        text: utterance.text, rate: utterance.rate, voiceURI: utterance.voice?.voiceURI ?? null, ...status,
      })),
      start: (index) => {
        const record = recordAt(index)
        record.started = true
        emit('start', record)
      },
      word: (start, length, index) => emit('boundary', recordAt(index), { name: 'word', charIndex: start, charLength: length }),
      end: (index) => {
        const record = recordAt(index)
        record.ended = true
        if (records.indexOf(record) === current) current = null
        emit('end', record)
      },
      fail: (error, index) => {
        const record = recordAt(index)
        const event = Object.assign(new Event('error'), { error, utterance: record.utterance }) as SpeechSynthesisErrorEvent
        record.utterance.onerror?.call(record.utterance, event)
        record.utterance.dispatchEvent(event)
      },
      setVoices: (next) => {
        voices = next
        const event = new Event('voiceschanged')
        synth.onvoiceschanged?.call(synth as unknown as SpeechSynthesis, event)
        synth.dispatchEvent(event)
      },
      cancelCount: () => cancellations,
      voicesListed: () => listed,
      pauses: () => pauses.filter((pause) => !pause.done).map((pause) => pause.ms),
      passPauses: () => { for (const pause of [...pauses]) pause.run() },
    }

    class TestSynthesis extends EventTarget {
      onvoiceschanged: SpeechSynthesis['onvoiceschanged'] = null
      get pending() { return false }
      get paused() { return paused }
      get speaking() { return current !== null }
      getVoices() {
        if (!asked) {
          asked = true
          window.setTimeout(() => { listed = true; harness.setVoices(voices) }, 50)
        }
        return listed ? voices : []
      }
      speak(utterance: SpeechSynthesisUtterance) {
        const index = records.length
        records.push({ utterance, started: false, ended: false, canceled: false })
        current = index
        paused = false
        if (autoStart) setTimer(() => {
          if (!records[index].canceled && !records[index].ended) harness.start(index)
        }, 0)
      }
      cancel() {
        cancellations++
        for (const record of records) if (!record.ended) record.canceled = true
        current = null
        paused = false
      }
      pause() { paused = true }
      resume() { paused = false }
    }

    const synth = new TestSynthesis()
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, writable: true, value: TestUtterance })
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth })
    Object.defineProperty(window, '__readerVoice', { configurable: true, value: harness })
  }, {
    lazy: options.lazy ?? false,
    autoStart: options.autoStart ?? true,
    initialVoices: options.voices ?? [
      { name: 'Test US Local', lang: 'en-US', voiceURI: 'test-local-en-us', localService: true, default: true },
      { name: 'Test US Network', lang: 'en-US', voiceURI: 'test-network-en-us', localService: false, default: false },
      { name: 'Test UK Local', lang: 'en-GB', voiceURI: 'test-local-en-gb', localService: true, default: false },
    ],
  })
}

export const voiceHistory = (page: Page) => page.evaluate(() => (window as unknown as TestWindow).__readerVoice.history())

/** Whether the voices have been listed. Reading this does not ask for them, as `getVoices` would. */
export const voicesListed = (page: Page) => page.evaluate(() => (window as unknown as TestWindow).__readerVoice.voicesListed())

/** The rate the app should give one of the device's own voices for a speed, which depends on what the browser says it is. */
export const rateIn = async (page: Page, speed: number) =>
  engineRate(speed, paceOf(await page.evaluate(() => ({ agent: navigator.userAgent, vendor: navigator.vendor })), { localService: true }))

export const startVoice = (page: Page, index?: number) => page.evaluate((at) => (window as unknown as TestWindow).__readerVoice.start(at), index)

/** Ends an utterance and lets the pause after it pass at once, so the next sentence follows. */
export const finishVoice = (page: Page, index?: number) => page.evaluate((at) => {
  const voice = (window as unknown as TestWindow).__readerVoice
  voice.end(at)
  voice.passPauses()
}, index)

/** Ends an utterance and leaves the pause after it running. Returns the pauses now running, in milliseconds. */
export const endVoice = (page: Page, index?: number) => page.evaluate((at) => {
  const voice = (window as unknown as TestWindow).__readerVoice
  voice.end(at)
  return voice.pauses()
}, index)

export const emitVoiceWord = (page: Page, start: number, length: number, index?: number) =>
  page.evaluate(({ start, length, index }) => (window as unknown as TestWindow).__readerVoice.word(start, length, index), { start, length, index })

export const failVoice = (page: Page, error = 'synthesis-failed', index?: number) =>
  page.evaluate(({ error, index }) => (window as unknown as TestWindow).__readerVoice.fail(error, index), { error, index })

/** Finish real queued utterances until the app stops or the bounded limit is reached. */
export const drainVoice = (page: Page, limit = 100) => page.evaluate((max) => {
  const voice = (window as unknown as TestWindow).__readerVoice
  let count = 0
  while (count < max) {
    voice.passPauses()
    const history = voice.history()
    const last = history.at(-1)
    if (!last || last.ended || last.canceled) break
    if (!last.started) voice.start(history.length - 1)
    voice.end(history.length - 1)
    count++
  }
  return count
}, limit)
