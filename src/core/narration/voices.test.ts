import { describe, expect, it } from 'vitest'
import { describeVoice, pickVoice, rankVoices, type VoiceInfo } from './voices'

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
      // Premium and Natural voices first, on the device before over the network. Then Enhanced.
      'Ava', 'Microsoft Aria Online (Natural) - English (United States)', 'Evan (Enhanced)',
      // The rest of US English: well-known voices, others on the device, then the network.
      'Samantha', 'Unlisted', 'Google US English',
      // Other English, in the order the browser listed them.
      'Daniel', 'Karen',
      // Eloquence voices last.
      'Eddy (English (United States))', 'Shelley', 'Grandma (English (United Kingdom))',
    ])
  })

  it('puts a better voice with another accent ahead of a plain US one', () => {
    expect(rankVoices([voice('Samantha'), voice('Daniel (Enhanced)', 'en-GB')]).map((v) => v.name)).toEqual(['Daniel (Enhanced)', 'Samantha'])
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

describe('voice names for the picker', () => {
  it('shortens a name and reads its region and quality', () => {
    expect(describeVoice(voice('Microsoft Aria Online (Natural) - English (United States)', 'en-US', false))).toEqual({ name: 'Aria', region: 'US', quality: 'Natural', robotic: false })
    expect(describeVoice(voice('Ava', 'en-US', true, 'com.apple.voice.premium.en-US.Ava'))).toEqual({ name: 'Ava', region: 'US', quality: 'Premium', robotic: false })
    expect(describeVoice(voice('Daniel (Enhanced)', 'en_GB'))).toEqual({ name: 'Daniel', region: 'GB', quality: 'Enhanced', robotic: false })
    expect(describeVoice(voice('Google UK English Female', 'en-GB', false))).toEqual({ name: 'Google UK English Female', region: 'GB', quality: '', robotic: false })
    expect(describeVoice(voice('Eddy (English (United States))', 'en'))).toEqual({ name: 'Eddy', region: '', quality: '', robotic: true })
    expect(describeVoice(voice('Shelley', 'en-GB', true, 'com.apple.eloquence.en-GB.Shelley')).robotic).toBe(true)
  })
})
