import { describe, expect, it } from 'vitest'
import { pickVoice, rankVoices, type VoiceInfo } from './voices'

const voice = (name: string, lang = 'en-US', localService = true, voiceURI = name): VoiceInfo => ({ name, lang, localService, voiceURI })

const installed = [
  voice('Albert'), voice('Bad News'), voice('Fred'), voice('Whisper'), voice('Pipe Organ'),
  voice('Eddy (English (United States))'),
  voice('Grandma (English (United Kingdom))', 'en-GB'),
  voice('Shelley', 'en-US', true, 'com.apple.eloquence.en-US.Shelley'),
  voice('Google US English', 'en-US', false),
  voice('Daniel', 'en-GB'),
  voice('Unlisted', 'en_US'),
  voice('Samantha'),
  voice('Thomas', 'fr-FR'),
  voice('Microsoft Aria Online (Natural) - English (United States)', 'en-US', false),
  voice('Ava', 'en-US', true, 'com.apple.voice.premium.en-US.Ava'),
  voice('Karen', 'en-AU'),
  voice('Evan (Enhanced)'),
]

describe('voice ranking', () => {
  it('orders English voices best first and leaves out novelty voices', () => {
    expect(rankVoices(installed).map((v) => v.name)).toEqual([
      // US English on the device: quality marks, then well-known voices, then the rest.
      'Ava', 'Evan (Enhanced)', 'Samantha', 'Unlisted',
      // US English over the network.
      'Microsoft Aria Online (Natural) - English (United States)', 'Google US English',
      // Other English, in the order the browser listed them.
      'Daniel', 'Karen',
      // Eloquence voices last.
      'Eddy (English (United States))', 'Shelley', 'Grandma (English (United Kingdom))',
    ])
  })

  it('breaks a tie with the system default voice', () => {
    expect(rankVoices([voice('Tessa', 'en-ZA'), { ...voice('Rishi', 'en-IN'), default: true }]).map((v) => v.name)).toEqual(['Rishi', 'Tessa'])
  })

  it('returns the same voice objects it was given', () => {
    const ranked = rankVoices(installed)
    expect(ranked.every((v) => installed.includes(v))).toBe(true)
  })
})

describe('voice choice', () => {
  it('uses the saved voice when it is installed', () => {
    expect(pickVoice(installed, 'Daniel')?.name).toBe('Daniel')
    expect(pickVoice(installed, 'com.apple.voice.premium.en-US.Ava')?.name).toBe('Ava')
    expect(pickVoice([voice('Thomas', 'fr-FR')], 'Thomas')?.name).toBe('Thomas')
  })

  it('falls back to the top-ranked voice for automatic or missing choices', () => {
    expect(pickVoice(installed, '')?.name).toBe('Ava')
    expect(pickVoice(installed, 'Removed voice')?.name).toBe('Ava')
    expect(pickVoice([], '')).toBeUndefined()
    expect(pickVoice([voice('Thomas', 'fr-FR'), voice('Albert')], '')).toBeUndefined()
  })
})
