/** The parts of SpeechSynthesisVoice that voice ranking reads. */
export type VoiceInfo = { name: string; lang: string; voiceURI: string; localService: boolean; default?: boolean }

const NOVELTY = new Set([
  'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos', 'good news', 'jester', 'organ', 'superstar',
  'trinoids', 'whisper', 'wobble', 'zarvox', 'deranged', 'hysterical', 'pipe organ', 'fred', 'junior', 'ralph', 'kathy', 'princess',
])
const ELOQUENCE = new Set(['eddy', 'flo', 'grandma', 'grandpa', 'reed', 'rocko', 'sandy', 'shelley'])
const KNOWN = /^(?:microsoft\s+)?(?:samantha|ava|allison|susan|zoe|evan|nathan|tom|karen|daniel|moira|serena|aria|jenny|guy)\b/i

// Strips suffixes such as " (Enhanced)", " (English (United States))", and " - English (United States)".
const baseName = (voice: VoiceInfo) => voice.name.replace(/\s+[(-].*$/, '').trim().toLowerCase()
const language = (voice: VoiceInfo) => voice.lang.replace('_', '-').toLowerCase()

/** The mark of quality a voice's name or id carries: Premium, Natural (Neural counts as Natural), Enhanced, or none. */
function quality(voice: VoiceInfo) {
  const label = `${voice.name} ${voice.voiceURI}`
  return /premium/i.test(label) ? 'Premium' : /natural|neural/i.test(label) ? 'Natural' : /enhanced/i.test(label) ? 'Enhanced' : ''
}

/** Apple's Eloquence voices: an older, robotic kind of speech. */
const isEloquence = (voice: VoiceInfo) => ELOQUENCE.has(baseName(voice)) || /eloquence/i.test(voice.voiceURI)

function score(voice: VoiceInfo) {
  const grade = { Premium: 2, Natural: 2, Enhanced: 1, '': 0 }[quality(voice)]
  // Each tier outweighs everything below it.
  return (isEloquence(voice) ? 0 : 64) + grade * 16 + (language(voice).startsWith('en-us') ? 8 : 0) + (voice.localService ? 4 : 0)
    + (KNOWN.test(voice.name) ? 2 : 0) + (voice.default ? 1 : 0)
}

/**
 * English voices, best first: Premium, Natural, or Neural voices, then Enhanced ones, then the rest. Within a
 * grade, US English comes before other English, on-device voices (steadier word timing) before network ones, and
 * well-known good voices before the others. Novelty voices are left out and Eloquence voices go last.
 */
export function rankVoices<V extends VoiceInfo>(voices: readonly V[]): V[] {
  return voices
    .filter((voice) => /^en(?:-|$)/.test(language(voice)) && !NOVELTY.has(baseName(voice)))
    .map((voice, index) => ({ voice, index, score: score(voice) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ voice }) => voice)
}

/** The voice with this voiceURI when it is installed, otherwise the top-ranked voice. An empty voiceURI means automatic. */
export function pickVoice<V extends VoiceInfo>(voices: readonly V[], voiceURI: string): V | undefined {
  return (voiceURI ? voices.find((voice) => voice.voiceURI === voiceURI) : undefined) ?? rankVoices(voices)[0]
}

/**
 * A voice as the picker shows it: a short name, the region its accent is from, as a two-letter code, the mark of
 * quality its name carries, and whether it is one of the older robotic voices.
 * "Microsoft Aria Online (Natural) - English (United States)" is Aria, US, Natural.
 */
export function describeVoice(voice: VoiceInfo): { name: string; region: string; quality: string; robotic: boolean } {
  const name = voice.name.replace(/^Microsoft\s+/i, '').replace(/\s+Online\b/i, '').replace(/\s+[(-].*$/, '').trim()
  return { name: name || voice.name, region: language(voice).split('-')[1]?.toUpperCase() ?? '', quality: quality(voice), robotic: isEloquence(voice) }
}
