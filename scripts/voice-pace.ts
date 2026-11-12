import { chromium, firefox, webkit, type Browser } from '@playwright/test'
import { engineRate, paceOf } from '../src/core/narration/pace.ts'
import { pickVoice } from '../src/core/narration/voices.ts'

// Times this machine's real voices at speeds across the slider and prints the speed that played.
// `src/core/narration/pace.ts` turns a speed into the rate each browser needs, and this is the check on it.
// The volume is zero, so nothing sounds. Each browser takes about a minute and a half.
//
//   npm run voices:pace                              the voice the reader picks, in every browser Playwright has here
//   npm run voices:pace -- chrome,webkit Daniel      those browsers, and the first English voice with that name
//   npm run voices:pace -- webkit Samantha raw       the rate as it is, to see what the browser does by itself
//
// Browsers: chrome, webkit (Safari's engine), firefox. `npx playwright install webkit firefox` adds the last two.

const LINE = 'Rarely have we seen a person fail who has thoroughly followed our path. Those who do not recover are people who cannot or will not completely give themselves to this simple program.'
const SPEEDS = [1, 0.5, 0.75, 1.25, 1.5, 1.75, 2]

const [browserList = 'chrome,webkit,firefox', wanted = '', mode = ''] = process.argv.slice(2)
const raw = mode === 'raw'

const launchers: Record<string, () => Promise<Browser>> = {
  chrome: () => chromium.launch(process.platform === 'darwin' ? { channel: 'chrome' } : {}),
  webkit: () => webkit.launch(),
  firefox: () => firefox.launch(),
}

type Timing = { ms: number; span: number; error?: string }

for (const name of browserList.split(',')) {
  const launch = launchers[name]
  if (!launch) { console.log(`${name}: unknown browser`); continue }
  let browser: Browser
  try { browser = await launch() } catch { console.log(`${name}: not installed here`); continue }
  const page = await browser.newPage()
  // Chrome speaks only after the page has been clicked.
  await page.setContent('<button id="go">go</button>')
  await page.click('#go')
  const { voices, device } = await page.evaluate(async () => {
    const read = () => speechSynthesis.getVoices().map((v) => ({ name: v.name, lang: v.lang, voiceURI: v.voiceURI, localService: v.localService, default: v.default }))
    if (!read().length) await new Promise((done) => { speechSynthesis.onvoiceschanged = done; setTimeout(done, 3000) })
    return { voices: read(), device: { agent: navigator.userAgent, vendor: navigator.vendor } }
  })
  const named = wanted && voices.find((v) => /^en/i.test(v.lang) && v.name.toLowerCase().includes(wanted.toLowerCase()))
  const voice = named || pickVoice(voices, '')
  if (!voice) { console.log(`${name}: no English voice`); await browser.close(); continue }
  const pace = paceOf(device, voice)
  console.log(`\n${name}: ${voice.name} (${voice.lang}), rule: ${pace}${raw ? ', rates as they are' : ''}`)
  console.log('  speed  rate   seconds  played')
  let normal = 0
  for (const speed of SPEEDS) {
    const rate = raw ? speed : engineRate(speed, pace)
    const timing: Timing = await page.evaluate(({ line, rate, uri }) => new Promise<Timing>((done) => {
      const utterance = new SpeechSynthesisUtterance(line)
      const voice = speechSynthesis.getVoices().find((v) => v.voiceURI === uri)
      if (voice) { utterance.voice = voice; utterance.lang = voice.lang }
      utterance.rate = rate
      utterance.volume = 0
      let start = 0, first = 0, last = 0
      utterance.onstart = () => { start = performance.now() }
      utterance.onboundary = (event) => {
        if (event.name !== 'word') return
        last = performance.now()
        first ||= last
      }
      utterance.onend = () => done({ ms: performance.now() - start, span: last - first })
      utterance.onerror = (event) => done({ ms: 0, span: 0, error: event.error })
      // A strong reference, so the utterance lasts until the voice finishes.
      Object.assign(window, { keep: utterance })
      speechSynthesis.speak(utterance)
      setTimeout(() => done({ ms: 0, span: 0, error: 'no end after 90 seconds' }), 90000)
    }), { line: LINE, rate, uri: voice.voiceURI })
    if (timing.error) { console.log(`  ${speed.toFixed(2)}   ${rate.toFixed(3)}  ${timing.error}`); continue }
    // The time from the first word to the last is the speaking itself. A voice with no word events is timed whole.
    const time = timing.span || timing.ms
    if (speed === 1) normal = time
    console.log(`  ${speed.toFixed(2)}   ${rate.toFixed(3)}  ${(time / 1000).toFixed(1).padStart(7)}  ${normal ? `${(normal / time).toFixed(2)}×` : ''}`)
  }
  await browser.close()
}
