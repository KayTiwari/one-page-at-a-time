import { describe, expect, it } from 'vitest'
import { RATE_MAX, RATE_MIN, RATE_STEP } from '../storage'
import { engineRate, paceOf, type Device } from './pace'

const APPLE = 'Apple Computer, Inc.'
const GOOGLE = 'Google Inc.'
const device = (agent: string, vendor: string): Device => ({ agent, vendor })
const safari = device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Safari/605.1.15', APPLE)
const iphone = device('Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1', APPLE)
const iphoneChrome = device('Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/157.0.0.0 Mobile/15E148 Safari/604.1', APPLE)
const firefoxMac = device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:145.0) Gecko/20100101 Firefox/145.0', '')
const chromeMac = device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36', GOOGLE)
const chromeWindows = device('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36', GOOGLE)
const android = device('Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36', GOOGLE)

// What Apple's synthesizer plays for the number it is given, as timed: half speed at 0, normal at 0.5, four times at 1.
const appleSpeed = (rate: number) => rate <= 0.5 ? 0.5 + rate : 1 + (rate - 0.5) * 6
// What each browser hands Apple's synthesizer for a rate, from the browser's own source.
const played = {
  halved: (rate: number) => appleSpeed(Math.min(1, rate / 2)),
  chromium: (rate: number) => appleSpeed(rate < 1 ? rate / 2 : 0.5 + Math.min(rate - 1, 3) / 6),
}
const speeds = Array.from({ length: Math.round((RATE_MAX - RATE_MIN) / RATE_STEP) + 1 }, (_, i) => Math.round((RATE_MIN + i * RATE_STEP) * 100) / 100)

describe('the rule a browser follows for a rate', () => {
  it('is halved in Safari, in every iPhone browser, and in Firefox on a Mac', () => {
    for (const each of [safari, iphone, iphoneChrome, firefoxMac]) expect(paceOf(each, { localService: true })).toBe('halved')
    expect(paceOf(safari)).toBe('halved')
    // An iPhone browser runs on Safari's engine even if it names another.
    expect(paceOf({ ...iphoneChrome, vendor: GOOGLE }, { localService: true })).toBe('halved')
  })

  it('is Chromium\'s for a Mac\'s own voices in Chrome, and plain for a network voice', () => {
    expect(paceOf(chromeMac, { localService: true })).toBe('chromium')
    expect(paceOf(chromeMac)).toBe('chromium')
    expect(paceOf(chromeMac, { localService: false })).toBe('plain')
  })

  it('is plain away from Apple devices', () => {
    for (const each of [chromeWindows, android, device('', '')]) expect(paceOf(each, { localService: true })).toBe('plain')
  })
})

describe('the rate that plays at a chosen speed', () => {
  it('leaves a plain rate alone', () => {
    for (const speed of speeds) expect(engineRate(speed, 'plain')).toBe(speed)
  })

  it('is what Safari needs: 2× is a rate of 1.333, where a rate of 2 would play at four times normal', () => {
    expect(played.halved(2)).toBe(4)
    expect(engineRate(2, 'halved')).toBe(1.333)
    expect(engineRate(1.5, 'halved')).toBe(1.167)
    expect(engineRate(1, 'halved')).toBe(1)
    expect(engineRate(0.75, 'halved')).toBe(0.5)
  })

  it('changes Chrome on a Mac only below 1', () => {
    expect(played.chromium(0.5)).toBe(0.75)
    expect(engineRate(0.75, 'chromium')).toBe(0.5)
    for (const speed of speeds.filter((s) => s >= 1)) expect(engineRate(speed, 'chromium')).toBe(speed)
  })

  it('plays every speed on the slider as the number shown, down to the slowest Apple\'s voices go', () => {
    for (const pace of ['halved', 'chromium'] as const) {
      // The lowest rate allowed plays at 0.55 times normal, so the slider's last step sounds the same as the one above it.
      expect(played[pace](engineRate(RATE_MIN, pace))).toBeCloseTo(0.55, 5)
      for (const speed of speeds.filter((s) => s >= 0.55)) expect(played[pace](engineRate(speed, pace))).toBeCloseTo(speed, 2)
    }
  })

  it('never slows down as the slider goes up', () => {
    for (const pace of ['halved', 'chromium', 'plain'] as const) {
      const rates = speeds.map((speed) => engineRate(speed, pace))
      expect(rates).toEqual([...rates].sort((a, b) => a - b))
    }
  })
})
