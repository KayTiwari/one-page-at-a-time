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

function score(voice: VoiceInfo) {
  const label = `${voice.name} ${voice.voiceURI}`
  const quality = /premium|natural|neural/i.test(label) ? 2 : /enhanced/i.test(label) ? 1 : 0
  const eloquence = ELOQUENCE.has(baseName(voice)) || /eloquence/i.test(voice.voiceURI)
  // Each tier outweighs everything below it.
  return (eloquence ? 0 : 64) + (language(voice).startsWith('en-us') ? 32 : 0) + (voice.localService ? 16 : 0)
    + quality * 4 + (KNOWN.test(voice.name) ? 2 : 0) + (voice.default ? 1 : 0)
}

/**
 * English voices, best first: US English before other English, on-device voices (steadier word timing)
 * before network ones, then Premium, Natural, Neural, or Enhanced voices and well-known good voices.
 * Novelty voices are left out and Eloquence voices go last.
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
