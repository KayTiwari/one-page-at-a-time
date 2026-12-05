import { afterEach, describe, expect, it, vi } from 'vitest'
import { Narration } from './narration'
import { RecordedNarrator, recordedVoices } from './recorded'
import type { WebSpeechNarrator } from './web-speech'

describe('choosing who reads', () => {
  afterEach(() => vi.unstubAllGlobals())
  const voice = recordedVoices[0]
  const passage = { sectionId: voice.sections[0], blockId: '1.1', text: 'War fever ran high.', from: 0, end: 19 }
  const fakes = () => {
    const speech = { speak: vi.fn(), stop: vi.fn() }
    const recorded = { speak: vi.fn(), stop: vi.fn(), prepare: vi.fn() }
    return { speech, recorded, narration: new Narration(speech as unknown as WebSpeechNarrator, recorded as unknown as RecordedNarrator) }
  }

  it('reads a recorded chapter from its recording when there is a connection', () => {
    vi.spyOn(RecordedNarrator, 'supported').mockReturnValue(true)
    vi.stubGlobal('navigator', { onLine: true })
    const { speech, recorded, narration } = fakes()
    narration.speak(passage, 1, voice.uri, {} as never)
    expect(recorded.speak).toHaveBeenCalledTimes(1)
    expect(speech.speak).not.toHaveBeenCalled()
  })

  it('hands a recorded chapter to a device voice at once when there is no connection', () => {
    vi.spyOn(RecordedNarrator, 'supported').mockReturnValue(true)
    vi.stubGlobal('navigator', { onLine: false })
    const { speech, recorded, narration } = fakes()
    const onFallback = vi.fn()
    narration.speak(passage, 1.25, voice.uri, { onFallback } as never)
    expect(recorded.speak).not.toHaveBeenCalled()
    expect(onFallback).toHaveBeenCalledTimes(1)
    // A recorded voice has no device voice of its own, so the best one on the device reads.
    expect(speech.speak).toHaveBeenCalledWith('War fever ran high.', 1.25, '', expect.anything())
  })
})
