import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Narration } from './narration'
import { RecordedNarrator, recordedVoiceFor, stretch, wordAt, wordsOf, type Player, type RecordedVoice, type SectionTimings } from './recorded'
import type { WebSpeechNarrator } from './web-speech'

const TEXT = 'One two. Three four.'
// One 0-3, two 4-7, Three 9-14, four 15-19, each with the milliseconds it starts and ends at.
const TIMINGS: SectionTimings = {
  voice: 'heart', section: 'bills-story',
  blocks: { '1.1': { hash: 'x', ms: 2200, words: [0, 3, 100, 300, 4, 7, 300, 600, 9, 14, 1200, 1500, 15, 19, 1500, 1900] } },
}
const words = wordsOf(TIMINGS.blocks['1.1'])

class FakePlayer implements Player {
  src = ''
  currentTime = 0
  playbackRate = 1
  defaultPlaybackRate = 1
  muted = false
  ended = false
  readyState = 4
  private listeners = new Map<string, Set<() => void>>()
  play = vi.fn(async () => {})
  pause = vi.fn()
  addEventListener(type: string, listener: () => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type)!.add(listener)
  }
  removeEventListener(type: string, listener: () => void) { this.listeners.get(type)?.delete(listener) }
  emit(type: string) { for (const listener of [...(this.listeners.get(type) ?? [])]) listener() }
  listening(type: string) { return this.listeners.get(type)?.size ?? 0 }
}

describe('which recorded voice reads a section', () => {
  const voices: RecordedVoice[] = [
    { id: 'heart', uri: 'recorded:heart', name: 'Heart', sections: ['bills-story'] },
    { id: 'michael', uri: 'recorded:michael', name: 'Michael', sections: ['bills-story', 'how-it-works'] },
  ]
  it('is the first that has the section when the choice is automatic', () => {
    expect(recordedVoiceFor('', 'bills-story', voices)?.id).toBe('heart')
    expect(recordedVoiceFor('', 'how-it-works', voices)?.id).toBe('michael')
    expect(recordedVoiceFor('', 'to-wives', voices)).toBeUndefined()
  })
  it('is the one the reader chose, or another recorded voice where that one has no recording', () => {
    expect(recordedVoiceFor('recorded:michael', 'bills-story', voices)?.id).toBe('michael')
    expect(recordedVoiceFor('recorded:heart', 'how-it-works', voices)?.id).toBe('michael')
    expect(recordedVoiceFor('recorded:heart', 'to-wives', voices)).toBeUndefined()
  })
  it('is none when the reader chose a device voice', () => {
    expect(recordedVoiceFor('com.apple.voice.compact.en-US.Samantha', 'bills-story', voices)).toBeUndefined()
  })
})

describe('word times', () => {
  it('finds the word being spoken: the last one that has begun', () => {
    expect([0, 100, 299, 300, 900, 1200, 5000].map((ms) => wordAt(words, ms))).toEqual([-1, 0, 0, 1, 1, 2, 3])
  })
  it('plays a whole passage from the start to the end of the recording', () => {
    expect(stretch(words, 0, TEXT.length, TEXT.length)).toEqual({ first: 0, last: 3, seek: 0, stop: Infinity })
  })
  it('starts a little before the word at an offset, and stops after the last word of a stretch that ends early', () => {
    expect(stretch(words, 9, TEXT.length, TEXT.length)).toMatchObject({ first: 2, last: 3, seek: 1140, stop: Infinity })
    // The first sentence only: it stops 350 ms after "two" ends, before "Three" begins.
    expect(stretch(words, 0, 8, TEXT.length)).toEqual({ first: 0, last: 1, seek: 0, stop: 950 })
    // An offset inside a word starts at that word.
    expect(stretch(words, 5, TEXT.length, TEXT.length).first).toBe(1)
  })
})

describe('recorded narration', () => {
  let player: FakePlayer
  let frames: (() => void)[]
  let timings: ReturnType<typeof vi.fn<(voice: string, sectionId: string) => Promise<SectionTimings>>>
  let narrator: RecordedNarrator
  const callbacks = () => ({
    onWord: vi.fn(), onSentence: vi.fn(), onRest: vi.fn(), onTracking: vi.fn(), onEnd: vi.fn(), onError: vi.fn(), onInterrupted: vi.fn(), onUnavailable: vi.fn(),
  })
  const source = (from = 0, end = TEXT.length) => ({ voice: 'heart', sectionId: 'bills-story', blockId: '1.1', text: TEXT, from, end })
  /** Moves the recording to `ms` and runs the next frame. */
  const at = (ms: number) => { player.currentTime = ms / 1000; frames.at(-1)?.() }
  const settle = () => vi.advanceTimersByTimeAsync(0)

  beforeEach(() => {
    vi.useFakeTimers()
    player = new FakePlayer()
    frames = []
    timings = vi.fn(async () => TIMINGS)
    narrator = new RecordedNarrator({ player: () => player, timings, frame: (run) => frames.push(run), cancelFrame: () => {} })
  })
  afterEach(() => { narrator.stop(); vi.useRealTimers(); vi.unstubAllGlobals() })

  it('plays the passage at the chosen speed, inside the press that asked for it', async () => {
    narrator.prepare('heart', 'bills-story')
    await settle()
    const cb = callbacks()
    narrator.speak(source(), 2, cb)
    expect(player.src).toBe('/narration/heart/1.1.m4a')
    expect([player.playbackRate, player.defaultPlaybackRate, player.muted]).toEqual([2, 2, false])
    expect(player.play).toHaveBeenCalledTimes(1)
    expect(cb.onTracking).toHaveBeenCalledWith('word')
    expect(timings).toHaveBeenCalledTimes(1)
  })

  it('reports each sentence and word as the recording reaches it', async () => {
    narrator.prepare('heart', 'bills-story')
    await settle()
    const cb = callbacks()
    narrator.speak(source(), 1, cb)
    at(0)
    expect(cb.onSentence).toHaveBeenLastCalledWith(0, 8)
    expect(cb.onWord).toHaveBeenLastCalledWith(0, 3)
    at(350)
    expect(cb.onWord).toHaveBeenLastCalledWith(4, 7)
    at(400)
    expect(cb.onWord).toHaveBeenCalledTimes(2)
    // In the quiet after the sentence, the place moves on to the next one.
    at(800)
    expect(cb.onRest).toHaveBeenCalledWith(9)
    at(1250)
    expect(cb.onSentence).toHaveBeenLastCalledWith(9, 20)
    expect(cb.onWord).toHaveBeenLastCalledWith(9, 14)
    expect(cb.onRest).toHaveBeenCalledTimes(1)
    player.ended = true
    player.emit('pause')
    player.emit('ended')
    expect(cb.onEnd).toHaveBeenCalledTimes(1)
    expect(cb.onInterrupted).not.toHaveBeenCalled()
  })

  it('starts at the word an offset falls in, and counts positions from that offset', async () => {
    narrator.prepare('heart', 'bills-story')
    await settle()
    const cb = callbacks()
    narrator.speak(source(9), 1, cb)
    expect(player.src).toBe('/narration/heart/1.1.m4a#t=1.140')
    expect(player.muted).toBe(false)
    at(1140)
    expect(cb.onSentence).toHaveBeenLastCalledWith(0, 11)
    expect(cb.onWord).toHaveBeenLastCalledWith(0, 5)
    at(1600)
    expect(cb.onWord).toHaveBeenLastCalledWith(6, 10)
  })

  it('stops where a stretch ends before the passage does', async () => {
    narrator.prepare('heart', 'bills-story')
    await settle()
    const cb = callbacks()
    narrator.speak(source(0, 8), 1, cb)
    at(900)
    expect(cb.onEnd).not.toHaveBeenCalled()
    at(960)
    expect(cb.onEnd).toHaveBeenCalledTimes(1)
    expect(player.pause).toHaveBeenCalled()
    expect(cb.onWord).not.toHaveBeenCalledWith(9, 14)
  })

  it('plays with the sound off until the word times arrive, then moves to the right word', async () => {
    const cb = callbacks()
    narrator.speak(source(9), 1, cb)
    expect(player.play).toHaveBeenCalledTimes(1)
    expect(player.muted).toBe(true)
    at(500)
    expect(cb.onWord).not.toHaveBeenCalled()
    await settle()
    expect(player.currentTime).toBe(1.14)
    expect(player.muted).toBe(false)
    expect(cb.onWord).toHaveBeenLastCalledWith(0, 5)
  })

  it('says so when a recording cannot be had, and ignores a play that a newer one cut short', async () => {
    timings.mockRejectedValueOnce(new Error('offline'))
    const cb = callbacks()
    narrator.speak(source(), 1, cb)
    await settle()
    expect(cb.onUnavailable).toHaveBeenCalledTimes(1)
    // The fetch is tried again at the next Listen.
    const next = callbacks()
    narrator.speak(source(), 1, next)
    await settle()
    expect(next.onUnavailable).not.toHaveBeenCalled()
    player.emit('error')
    expect(next.onUnavailable).toHaveBeenCalledTimes(1)

    const cut = callbacks()
    player.play.mockRejectedValueOnce(Object.assign(new Error('cut short'), { name: 'AbortError' }))
    narrator.speak(source(), 1, cut)
    await settle()
    expect(cut.onUnavailable).not.toHaveBeenCalled()
    const refused = callbacks()
    player.play.mockRejectedValueOnce(Object.assign(new Error('not allowed'), { name: 'NotAllowedError' }))
    narrator.speak(source(), 1, refused)
    await settle()
    expect(refused.onUnavailable).toHaveBeenCalledTimes(1)
  })

  it('gives up on a recording that has not begun after six seconds', async () => {
    narrator.prepare('heart', 'bills-story')
    await settle()
    const stuck = callbacks()
    narrator.speak(source(), 1, stuck)
    vi.advanceTimersByTime(5999)
    expect(stuck.onUnavailable).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(stuck.onUnavailable).toHaveBeenCalledTimes(1)
    // One that is moving is left alone.
    const fine = callbacks()
    narrator.speak(source(), 1, fine)
    vi.advanceTimersByTime(4500)
    at(350)
    vi.advanceTimersByTime(1500)
    expect(fine.onUnavailable).not.toHaveBeenCalled()
    expect(fine.onWord).toHaveBeenLastCalledWith(4, 7)
  })

  it('goes quiet on stop, and reports a pause that came from outside', async () => {
    narrator.prepare('heart', 'bills-story')
    await settle()
    const cb = callbacks()
    narrator.speak(source(), 1, cb)
    at(350)
    player.emit('pause')
    expect(cb.onInterrupted).toHaveBeenCalledTimes(1)
    expect(player.listening('timeupdate')).toBe(0)

    const next = callbacks()
    narrator.speak(source(), 1, next)
    narrator.stop()
    at(350)
    player.emit('ended')
    expect(next.onWord).not.toHaveBeenCalled()
    expect(next.onEnd).not.toHaveBeenCalled()
    expect(next.onInterrupted).not.toHaveBeenCalled()
  })

  it('leaves a passage\'s pause before one that follows straight on, on a page that is showing', async () => {
    vi.stubGlobal('document', { visibilityState: 'visible' })
    narrator.prepare('heart', 'bills-story')
    await settle()
    const cb = callbacks()
    cb.onEnd.mockImplementationOnce(() => narrator.speak(source(), 1, callbacks()))
    narrator.speak(source(), 1, cb)
    player.emit('ended')
    expect(player.play).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(499)
    expect(player.play).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(player.play).toHaveBeenCalledTimes(2)
  })
})

describe('choosing between a recorded voice and a device voice', () => {
  const passage = { sectionId: 'bills-story', blockId: '1.1', text: TEXT, from: 9, end: 20 }
  const callbacks = () => ({ onWord: vi.fn(), onTracking: vi.fn(), onEnd: vi.fn(), onError: vi.fn(), onFallback: vi.fn() })
  const fakes = () => {
    const speech = { speak: vi.fn(), stop: vi.fn() }
    const recorded = { speak: vi.fn(), stop: vi.fn(), prepare: vi.fn() }
    return { speech, recorded, narration: new Narration(speech as unknown as WebSpeechNarrator, recorded as unknown as RecordedNarrator) }
  }
  beforeEach(() => vi.stubGlobal('window', { Audio: class {} }))
  afterEach(() => vi.unstubAllGlobals())

  it('plays the recording where the section has one and the choice is automatic or a recorded voice', () => {
    const { speech, recorded, narration } = fakes()
    narration.speak(passage, 1.5, '', callbacks())
    expect(recorded.speak).toHaveBeenCalledTimes(1)
    expect(recorded.speak.mock.calls[0][0]).toMatchObject({ sectionId: 'bills-story', blockId: '1.1', from: 9, end: 20 })
    expect(recorded.speak.mock.calls[0][1]).toBe(1.5)
    expect(speech.speak).not.toHaveBeenCalled()
    expect(speech.stop).toHaveBeenCalled()
  })

  it('gives a device voice the stretch of text, for a section with no recording or a device voice the reader chose', () => {
    const { speech, recorded, narration } = fakes()
    narration.speak({ ...passage, sectionId: 'to-wives' }, 1, 'recorded:heart', callbacks())
    expect(speech.speak).toHaveBeenLastCalledWith('Three four.', 1, '', expect.anything())
    narration.speak(passage, 1, 'Samantha', callbacks())
    expect(speech.speak).toHaveBeenLastCalledWith('Three four.', 1, 'Samantha', expect.anything())
    expect(recorded.speak).not.toHaveBeenCalled()
    expect(recorded.stop).toHaveBeenCalledTimes(2)
  })

  it('falls back to a device voice, and says so, when the recording cannot be had', () => {
    const { speech, recorded, narration } = fakes()
    const cb = callbacks()
    narration.speak(passage, 1, '', cb)
    recorded.speak.mock.calls[0][2].onUnavailable()
    expect(cb.onFallback).toHaveBeenCalledTimes(1)
    expect(speech.speak).toHaveBeenCalledWith('Three four.', 1, '', expect.anything())
  })
})
