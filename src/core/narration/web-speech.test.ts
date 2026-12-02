import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pauseAt, START_WAIT, WebSpeechNarrator } from './web-speech'

describe('web speech narration', () => {
  let utterances: SpeechSynthesisUtterance[]
  let voices: SpeechSynthesisVoice[]
  let narrator: WebSpeechNarrator
  const callbacks = () => ({ onWord: vi.fn(), onSentence: vi.fn(), onRest: vi.fn(), onTracking: vi.fn(), onEnd: vi.fn(), onError: vi.fn(), onInterrupted: vi.fn() })
  const start = (u: SpeechSynthesisUtterance) => u.onstart?.({} as SpeechSynthesisEvent)
  const end = (u: SpeechSynthesisUtterance) => u.onend?.({} as SpeechSynthesisEvent)
  const word = (u: SpeechSynthesisUtterance, charIndex: number, charLength?: number, name = 'word') =>
    u.onboundary?.({ name, charIndex, charLength } as SpeechSynthesisEvent)
  const fail = (u: SpeechSynthesisUtterance, error: string) => u.onerror?.({ error } as SpeechSynthesisErrorEvent)
  const voice = (name: string, lang: string) => ({ name, lang, voiceURI: name, localService: true, default: false }) as SpeechSynthesisVoice

  beforeEach(() => {
    vi.useFakeTimers()
    utterances = []
    voices = []
    class Utterance { lang = ''; rate = 1; voice = null; constructor(public text: string) {} }
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
    vi.stubGlobal('window', { SpeechSynthesisUtterance: Utterance, speechSynthesis: {
      cancel: vi.fn(), getVoices: () => voices, speak: (u: SpeechSynthesisUtterance) => utterances.push(u),
    } })
    narrator = new WebSpeechNarrator()
  })
  afterEach(() => { narrator.stop(); vi.useRealTimers(); vi.unstubAllGlobals() })

  it('speaks one sentence at a time and reads table separators as pauses', () => {
    const cb = callbacks()
    narrator.speak('Mr. Brown | His attention to my wife. | Sex relations.\nNext row.', 1.25, '', cb)
    expect(utterances.map((u) => u.text)).toEqual(['Mr. Brown , His attention to my wife.'])
    end(utterances[0])
    expect(utterances[1].text).toBe('Sex relations.')
    end(utterances[1])
    expect(utterances[2].text).toBe('Next row.')
    expect(utterances[2].rate).toBe(1.25)
    expect(cb.onEnd).not.toHaveBeenCalled()
    end(utterances[2])
    expect(cb.onEnd).toHaveBeenCalledTimes(1)
    expect(utterances).toHaveLength(3)
  })

  it('reports each sentence when its utterance starts', () => {
    const cb = callbacks()
    const text = 'Half measures availed us nothing. We stood at the turning point.'
    narrator.speak(text, 1, '', cb)
    expect(cb.onSentence).not.toHaveBeenCalled()
    start(utterances[0])
    expect(cb.onSentence).toHaveBeenLastCalledWith(0, 33)
    end(utterances[0])
    expect(cb.onSentence).toHaveBeenCalledTimes(1)
    start(utterances[1])
    expect(cb.onSentence).toHaveBeenLastCalledWith(34, text.length)
    expect(cb.onWord).not.toHaveBeenCalled()
  })

  it('works without an onSentence callback', () => {
    const { onWord, onTracking, onEnd, onError } = callbacks()
    narrator.speak('Hello world.', 1, '', { onWord, onTracking, onEnd, onError })
    expect(() => start(utterances[0])).not.toThrow()
  })

  it('follows sentences when the voice gives no word timing, and words once it does', () => {
    const cb = callbacks()
    narrator.speak('Hello world. Again here.', 1, '', cb)
    start(utterances[0])
    vi.advanceTimersByTime(1100)
    expect(cb.onTracking).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)
    expect(cb.onTracking).toHaveBeenCalledWith('sentence')
    expect(cb.onWord).not.toHaveBeenCalled()
    word(utterances[0], 6, 5)
    expect(cb.onTracking).toHaveBeenLastCalledWith('word')
    expect(cb.onWord).toHaveBeenCalledWith(6, 11)
  })

  it('stays on words while each sentence brings word timing', () => {
    const cb = callbacks()
    narrator.speak('Hello world. Again here. Last one.', 1, '', cb)
    start(utterances[0])
    word(utterances[0], 0, 5)
    vi.advanceTimersByTime(5000)
    end(utterances[0])
    start(utterances[1])
    word(utterances[1], 0, 5)
    vi.advanceTimersByTime(5000)
    expect(cb.onTracking.mock.calls).toEqual([['word']])
    end(utterances[1])
    start(utterances[2])
    vi.advanceTimersByTime(1300)
    expect(cb.onTracking.mock.calls).toEqual([['word'], ['sentence']])
  })

  it('takes word length from the text when the voice leaves charLength empty', () => {
    const cb = callbacks()
    const text = `We were “burned up.” It was plain\u2014then clear.`
    narrator.speak(text, 1, '', cb)
    start(utterances[0])
    word(utterances[0], 0, 0)
    word(utterances[0], 8)
    word(utterances[0], 16, 0)
    end(utterances[0])
    start(utterances[1])
    word(utterances[1], 7)
    expect(cb.onWord.mock.calls.map(([from, to]) => text.slice(from, to))).toEqual(['We', '“burned', 'up', 'plain'])
  })

  it('ignores other boundary names and keeps words inside their sentence', () => {
    const cb = callbacks()
    narrator.speak('Hello world. Again.', 1, '', cb)
    start(utterances[0])
    word(utterances[0], 0, 5, 'sentence')
    expect(cb.onWord).not.toHaveBeenCalled()
    expect(cb.onTracking).not.toHaveBeenCalled()
    word(utterances[0], 6, 50)
    expect(cb.onWord).toHaveBeenLastCalledWith(6, 12)
    word(utterances[0], 40, 5)
    word(utterances[0], Number.NaN, 5)
    expect(cb.onWord).toHaveBeenCalledTimes(1)
  })

  it('keeps positions relative to the full text across sentences and split long sentences', () => {
    const cb = callbacks()
    const text = 'First sentence here. Second one follows.'
    narrator.speak(text, 1, '', cb)
    end(utterances[0])
    word(utterances[1], 7, 3)
    expect(cb.onWord).toHaveBeenLastCalledWith(28, 31)
    expect(text.slice(28, 31)).toBe('one')

    const long = `${Array.from({ length: 80 }, (_, i) => `w${i}`).join(' ')}.`
    narrator.speak(long, 1, '', cb)
    const first = utterances.at(-1)!
    expect(first.text.length).toBeLessThanOrEqual(220)
    end(first)
    const second = utterances.at(-1)!
    const offset = long.indexOf(second.text)
    expect(offset).toBeGreaterThan(first.text.length)
    word(second, 0, 3)
    expect(cb.onWord).toHaveBeenLastCalledWith(offset, offset + 3)
  })

  it('ignores stale voice events after stop()', () => {
    const cb = callbacks()
    narrator.speak('Hello world. Again.', 1, '', cb)
    const old = utterances[0]
    start(old)
    narrator.stop()
    start(old)
    word(old, 6, 5)
    end(old)
    fail(old, 'synthesis-failed')
    vi.advanceTimersByTime(5000)
    expect(cb.onSentence).toHaveBeenCalledTimes(1)
    expect(cb.onWord).not.toHaveBeenCalled()
    expect(cb.onTracking).not.toHaveBeenCalled()
    expect(cb.onEnd).not.toHaveBeenCalled()
    expect(cb.onError).not.toHaveBeenCalled()
    expect(utterances).toHaveLength(1)
  })

  it('keeps an earlier passage from reaching the next one', () => {
    const first = callbacks()
    narrator.speak('One here. Two here.', 1, '', first)
    const old = utterances[0]
    const second = callbacks()
    narrator.speak('Three here. Four here.', 1, '', second)
    word(old, 0, 3)
    end(old)
    expect(utterances.map((u) => u.text)).toEqual(['One here.', 'Three here.'])
    expect(first.onWord).not.toHaveBeenCalled()
    expect(second.onWord).not.toHaveBeenCalled()
    expect(first.onEnd).not.toHaveBeenCalled()
  })

  it('reports voice failures', () => {
    const cb = callbacks()
    narrator.speak('Hello world. Again.', 1, '', cb)
    fail(utterances[0], 'synthesis-failed')
    expect(cb.onError).toHaveBeenCalledWith('This voice could not start. Try another voice in reading settings, then press play.')
    expect(cb.onInterrupted).not.toHaveBeenCalled()
    end(utterances[0])
    expect(cb.onEnd).not.toHaveBeenCalled()
    expect(utterances).toHaveLength(1)
  })

  it.each(['interrupted', 'canceled'])('stops when something outside the page cuts the voice off (%s)', (error) => {
    const cb = callbacks()
    narrator.speak('Hello world. Again.', 1, '', cb)
    const cancels = vi.mocked(window.speechSynthesis.cancel).mock.calls.length
    start(utterances[0])
    fail(utterances[0], error)
    expect(cb.onInterrupted).toHaveBeenCalledTimes(1)
    expect(cb.onError).not.toHaveBeenCalled()
    // The speech that took over keeps playing.
    expect(window.speechSynthesis.cancel).toHaveBeenCalledTimes(cancels)
    // Nothing more is read, and the stale utterance's later events are ignored.
    end(utterances[0])
    fail(utterances[0], error)
    vi.advanceTimersByTime(5000)
    expect(cb.onEnd).not.toHaveBeenCalled()
    expect(cb.onTracking).not.toHaveBeenCalled()
    expect(cb.onInterrupted).toHaveBeenCalledTimes(1)
    expect(utterances).toHaveLength(1)
  })

  it('keeps the tracking mode from one passage to the next until the voice changes', () => {
    const first = callbacks()
    narrator.speak('Hello world.', 1, '', first)
    start(utterances[0])
    word(utterances[0], 0, 5)
    expect(first.onTracking.mock.calls).toEqual([['word']])
    const second = callbacks()
    narrator.speak('Again here.', 1, '', second)
    start(utterances[1])
    word(utterances[1], 0, 5)
    expect(second.onTracking).not.toHaveBeenCalled()
    const other = callbacks()
    narrator.speak('Once more.', 1, 'Another voice', other)
    start(utterances[2])
    word(utterances[2], 0, 4)
    expect(other.onTracking.mock.calls).toEqual([['word']])
  })

  it('uses the chosen voice, or the best English voice when the choice is automatic', () => {
    voices = [voice('Albert', 'en-US'), voice('Daniel', 'en-GB'), voice('Samantha', 'en-US')]
    narrator.speak('Hello.', 1, '', callbacks())
    expect(utterances.at(-1)!.voice).toBe(voices[2])
    expect(utterances.at(-1)!.lang).toBe('en-US')
    narrator.speak('Hello.', 1, 'Daniel', callbacks())
    expect(utterances.at(-1)!.voice).toBe(voices[1])
    expect(utterances.at(-1)!.lang).toBe('en-GB')
    narrator.speak('Hello.', 1, 'Removed voice', callbacks())
    expect(utterances.at(-1)!.voice).toBe(voices[2])
    voices = []
    narrator.speak('Hello.', 1, '', callbacks())
    expect(utterances.at(-1)!.voice).toBeNull()
    expect(utterances.at(-1)!.lang).toBe('en-US')
  })

  it('stops with a message when the browser never starts a sentence', () => {
    const cb = callbacks()
    narrator.speak('Hello world.', 1, '', cb)
    vi.advanceTimersByTime(START_WAIT - 1)
    expect(cb.onError).not.toHaveBeenCalled()
    vi.advanceTimersByTime(2)
    expect(cb.onError).toHaveBeenCalledTimes(1)
  })

  it('does not report a sentence that started, or one that was stopped', () => {
    const cb = callbacks()
    narrator.speak('Hello world.', 1, '', cb)
    start(utterances[0])
    vi.advanceTimersByTime(START_WAIT + 1)
    expect(cb.onError).not.toHaveBeenCalled()
    narrator.speak('Again.', 1, '', cb)
    narrator.stop()
    vi.advanceTimersByTime(START_WAIT + 1)
    expect(cb.onError).not.toHaveBeenCalled()
  })

  it('asks for the voices ahead of the first Listen', () => {
    const getVoices = vi.spyOn(window.speechSynthesis, 'getVoices')
    WebSpeechNarrator.warm()
    expect(getVoices).toHaveBeenCalledTimes(1)
    vi.stubGlobal('window', {})
    expect(() => WebSpeechNarrator.warm()).not.toThrow()
  })

  it('hands over to the chosen voice at the next sentence when the list of voices arrives late', () => {
    narrator.speak('One. Two. Three.', 1, 'Daniel', callbacks())
    expect(utterances[0].voice).toBeNull()
    expect(utterances[0].lang).toBe('en-US')
    voices = [voice('Samantha', 'en-US'), voice('Daniel', 'en-GB')]
    end(utterances[0])
    expect(utterances[1].voice).toBe(voices[1])
    expect(utterances[1].lang).toBe('en-GB')
    // A voice found is kept for the rest of the passage.
    voices = [voice('Samantha', 'en-US')]
    end(utterances[1])
    expect(utterances[2].voice?.name).toBe('Daniel')
  })

  it('gives the voice the rate that plays at the chosen speed in this browser', () => {
    // Safari plays a rate of 2 at four times normal speed, so double speed there is a rate of 1.333.
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Safari/605.1.15',
      vendor: 'Apple Computer, Inc.',
    })
    narrator.speak('Hello. Goodbye.', 2, '', callbacks())
    expect(utterances[0].rate).toBe(1.333)
    end(utterances[0])
    expect(utterances[1].rate).toBe(1.333)
    narrator.speak('Hello.', 1, '', callbacks())
    expect(utterances.at(-1)!.rate).toBe(1)
  })

  describe('pauses, on a page that is showing', () => {
    beforeEach(() => vi.stubGlobal('document', { visibilityState: 'visible' }))

    it('leaves a pause after a sentence, and starts the first one at once', () => {
      narrator.speak('One. Two. Three.', 1, '', callbacks())
      expect(utterances).toHaveLength(1)
      end(utterances[0])
      vi.advanceTimersByTime(249)
      expect(utterances).toHaveLength(1)
      vi.advanceTimersByTime(1)
      expect(utterances.map((u) => u.text)).toEqual(['One.', 'Two.'])
    })

    it('shortens a pause more slowly than the speech as the speed rises', () => {
      expect([0.5, 1, 2].map((speed) => pauseAt(250, speed))).toEqual([354, 250, 177])
      narrator.speak('One. Two.', 2, '', callbacks())
      end(utterances[0])
      vi.advanceTimersByTime(176)
      expect(utterances).toHaveLength(1)
      vi.advanceTimersByTime(1)
      expect(utterances).toHaveLength(2)
    })

    it('leaves a shorter pause inside a long sentence that is spoken in parts', () => {
      const long = `${'We went on and on about it, '.repeat(9)}and then we stopped.`
      narrator.speak(long, 1, '', callbacks())
      expect(utterances[0].text.endsWith(',')).toBe(true)
      end(utterances[0])
      vi.advanceTimersByTime(119)
      expect(utterances).toHaveLength(1)
      vi.advanceTimersByTime(1)
      expect(utterances).toHaveLength(2)
    })

    it('leaves a longer pause before a passage that follows straight on from the last', () => {
      const cb = callbacks()
      cb.onEnd.mockImplementationOnce(() => narrator.speak('Next passage.', 1, '', callbacks()))
      narrator.speak('Last words.', 1, '', cb)
      end(utterances[0])
      expect(cb.onEnd).toHaveBeenCalledTimes(1)
      vi.advanceTimersByTime(499)
      expect(utterances).toHaveLength(1)
      vi.advanceTimersByTime(1)
      expect(utterances[1].text).toBe('Next passage.')
      // A passage the reader starts later begins at once.
      narrator.speak('Another.', 1, '', callbacks())
      expect(utterances).toHaveLength(3)
    })

    it('says where the next sentence starts as each pause begins, and nothing after the last sentence', () => {
      const cb = callbacks()
      narrator.speak('One. Two. Three.', 1, '', cb)
      end(utterances[0])
      expect(cb.onRest).toHaveBeenLastCalledWith(5)
      vi.advanceTimersByTime(250)
      end(utterances[1])
      expect(cb.onRest).toHaveBeenLastCalledWith(10)
      vi.advanceTimersByTime(250)
      end(utterances[2])
      expect(cb.onRest).toHaveBeenCalledTimes(2)
      expect(cb.onEnd).toHaveBeenCalledTimes(1)
    })

    it('says nothing more when reading stops during a pause', () => {
      const cb = callbacks()
      narrator.speak('One. Two.', 1, '', cb)
      end(utterances[0])
      narrator.stop()
      vi.advanceTimersByTime(1000)
      expect(utterances).toHaveLength(1)
      expect(cb.onEnd).not.toHaveBeenCalled()
    })

    it('goes straight on when the page is hidden, where timers run late', () => {
      vi.stubGlobal('document', { visibilityState: 'hidden' })
      narrator.speak('One. Two.', 1, '', callbacks())
      end(utterances[0])
      expect(utterances).toHaveLength(2)
    })
  })

  it('finishes at once when there is nothing to read', () => {
    const cb = callbacks()
    narrator.speak('  ', 1, '', cb)
    expect(utterances).toHaveLength(0)
    expect(cb.onEnd).toHaveBeenCalledTimes(1)
  })

  it('explains when the browser has no voice support', () => {
    vi.stubGlobal('window', {})
    const cb = callbacks()
    expect(WebSpeechNarrator.supported()).toBe(false)
    narrator.speak('Hello.', 1, '', cb)
    expect(cb.onError).toHaveBeenCalledWith('Read-aloud is unavailable in this browser. You can still read and reflect at your own pace.')
  })
})
