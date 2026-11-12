import type { VoiceInfo } from './voices'

/**
 * What a browser does with `utterance.rate`. The standard calls it a multiple of the voice's normal speed. On Apple
 * devices every browser hands it to Apple's synthesizer, which counts another way, and each browser converts by its
 * own rule:
 * - `halved`: Safari, every browser on an iPhone or iPad, and Firefox on a Mac. A rate of 2 plays at four times
 *   normal speed, and 1.5 at two and a half times.
 * - `chromium`: Chrome, Edge, and the other Chromium browsers on a Mac. True from 1 up. Below 1 it is too fast: a
 *   rate of 0.5 plays at three quarters speed.
 * - `plain`: everywhere else, where the rate is passed on as the multiple it says. No other system has been timed.
 *
 * `docs/design.md` has the timings, and `npm run voices:pace` takes them again.
 */
export type Pace = 'halved' | 'chromium' | 'plain'

/** What a browser says about itself: `agent` names the device, and `vendor` the engine. */
export type Device = { agent: string; vendor: string }

/** This browser, as it describes itself. */
export const thisDevice = (): Device => typeof navigator === 'undefined'
  ? { agent: '', vendor: '' }
  : { agent: navigator.userAgent ?? '', vendor: navigator.vendor ?? '' }

/** The rule this browser follows for this voice. */
export function paceOf(device: Device, voice?: Pick<VoiceInfo, 'localService'>): Pace {
  if (!/Macintosh|iPhone|iPad|iPod/.test(device.agent)) return 'plain'
  // Every iPhone and iPad browser runs on Safari's engine, whatever it calls itself.
  if (/iPhone|iPad|iPod/.test(device.agent) || !device.vendor.startsWith('Google')) return 'halved'
  // A voice that comes over the network is the browser maker's own, and never reaches Apple's synthesizer.
  return voice?.localService === false ? 'plain' : 'chromium'
}

/**
 * Apple's synthesizer takes a number from 0 to 1 and plays along two straight lines: 0 is half speed, 0.5 is normal,
 * and 1 is four times normal. This is the number that plays at `speed` times normal.
 */
const appleRate = (speed: number) => speed < 1 ? speed - 0.5 : 0.5 + (speed - 1) / 6

/** The lowest rate the standard allows. On Apple's voices it plays at a little over half speed. */
const SLOWEST = 0.1

/** The `utterance.rate` that plays at `speed` times the voice's normal pace. */
export function engineRate(speed: number, pace: Pace) {
  // Chromium converts rates from 1 up by itself. Below 1 it halves the rate, as the `halved` browsers do throughout.
  if (pace === 'plain' || (pace === 'chromium' && speed >= 1)) return speed
  return Math.max(SLOWEST, Math.round(appleRate(speed) * 2000) / 1000)
}

/** The `utterance.rate` that plays this voice at `speed` times its normal pace in this browser. */
export const rateFor = (speed: number, voice?: Pick<VoiceInfo, 'localService'>) => engineRate(speed, paceOf(thisDevice(), voice))
