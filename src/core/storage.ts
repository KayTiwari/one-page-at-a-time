import { blockById, EARLIER_EDITION_IDS, EDITION_ID, pages, slicesForPage, startPage } from './content/pages'
import { mergeHighlights } from './highlights'
import { readColors, THEMES, type Theme, type ThemeColors } from './theme'

export type Anchor = { blockId: string; start: number; end: number; quote: string }
/** gold fills the passage over a gold line, ink draws a solid line under it, and dotted a dotted one. */
export type HighlightStyle = 'gold' | 'ink' | 'dotted'
/** 'none' is a note with no highlight: a note on a whole paragraph, which shows as a small mark at its end. */
export type AnnotationStyle = HighlightStyle | 'none'
export type Annotation = {
  id: string; editionId: string; anchors: Anchor[]; quote: string;
  note: string; color: AnnotationStyle; createdAt: string
}
/** The reading typeface, which sets the whole interface. */
export type ReadingFont = 'source-serif' | 'literata' | 'atkinson'
export const READING_FONTS: ReadingFont[] = ['source-serif', 'literata', 'atkinson']
/** guided: after each paragraph and page. page: at the end of each page. quiet: off. */
export type CheckMode = 'guided' | 'page' | 'quiet'
export type Preferences = {
  fontSize: number; theme: Theme; rate: number; mode: CheckMode; voiceURI: string; shortcuts: boolean
  /** The colors of the reader's own theme, or null until they make one. The Custom theme needs them. */
  customTheme: ThemeColors | null
  /** Show the notes the book prints at the foot of a few pages. */
  footnotes: boolean
  font: ReadingFont
  /** The style a new highlight takes: the last one the reader chose. */
  highlightStyle: HighlightStyle
  /** Whether the Contents rail is open beside the page on wide screens. */
  contentsOpen: boolean
  /**
   * Whether a question starts closed: one line, the question itself, that a tap unfolds. Off, it starts with its
   * answers showing. Earlier builds saved `checksOpen`, closed by default, which is dropped so every reader starts open.
   */
  collapseChecks: boolean
}
export type ReaderState = {
  version: 1; page: number; blockId: string; offset: number;
  preferences: Preferences; annotations: Annotation[];
  /** Check ids the reader answered or skipped. Any answer counts. */
  completed: string[];
  /** The option text the reader chose, by check id. Skipped checks have none. */
  answers: Record<string, string>
  /** Saved annotations this build cannot place on the text. encodeState writes them back unchanged, so no save deletes them. */
  unreadable: unknown[]
  /** Saved top-level fields this build does not know, kept for the same reason. */
  extra: Record<string, unknown>
}

export const STORAGE_KEY = 'one-page-at-a-time:v1'
export const FONT_SIZES = [18, 20, 22, 24, 26]
/** Reading speed runs from half speed to double, in steps of 0.05. */
export const RATE_MIN = 0.5
export const RATE_MAX = 2
export const RATE_STEP = 0.05
/** A speed inside the range and on a step, or 1 for anything that is not a number. */
export const clampRate = (rate: unknown) => typeof rate === 'number' && Number.isFinite(rate)
  ? Math.round(Math.min(RATE_MAX, Math.max(RATE_MIN, rate)) * 20) / 20 : 1
export const HIGHLIGHT_STYLES: HighlightStyle[] = ['gold', 'ink', 'dotted']
// Earlier builds saved sage, gold, and rose, then gold, ink, and accent (a blue underline).
const STYLE_MIGRATION = new Map<unknown, AnnotationStyle>([
  ['sage', 'ink'], ['rose', 'dotted'], ['accent', 'dotted'], ['gold', 'gold'], ['ink', 'ink'], ['dotted', 'dotted'], ['none', 'none'],
])
const EDITIONS = new Set<unknown>([EDITION_ID, ...EARLIER_EDITION_IDS])
const FIELDS = new Set(['version', 'page', 'blockId', 'offset', 'preferences', 'annotations', 'completed', 'answers'])

export const initialState: ReaderState = {
  version: 1, page: startPage, blockId: slicesForPage(startPage)[0].block.id, offset: 0,
  preferences: {
    fontSize: 20, theme: 'system', rate: 1, mode: 'guided', voiceURI: '', shortcuts: true, footnotes: false,
    font: 'source-serif', highlightStyle: 'gold', contentsOpen: false, customTheme: null, collapseChecks: false,
  },
  annotations: [], completed: [], answers: {}, unreadable: [], extra: {},
}

export function isAnchor(value: unknown): value is Anchor {
  if (!value || typeof value !== 'object') return false
  const a = value as Anchor
  const block = blockById(a.blockId)
  return !!block && Number.isInteger(a.start) && Number.isInteger(a.end) && a.start >= 0 &&
    a.end > a.start && a.end <= block.text.length && a.quote === block.text.slice(a.start, a.end)
}

/** The anchor as saved, or moved to the one place its quote appears in the same block, for text that shifted. */
function placeAnchor(value: unknown): Anchor | null {
  if (isAnchor(value)) return { blockId: value.blockId, start: value.start, end: value.end, quote: value.quote }
  const { blockId, quote } = (value ?? {}) as Partial<Anchor>
  const text = blockId ? blockById(blockId)?.text : undefined
  if (!text || !blockId || typeof quote !== 'string' || !quote) return null
  const at = text.indexOf(quote)
  return at >= 0 && text.indexOf(quote, at + 1) < 0 ? { blockId, start: at, end: at + quote.length, quote } : null
}

function decodeAnnotation(value: unknown): Annotation | null {
  const a = (value ?? {}) as Record<string, unknown>
  const color = STYLE_MIGRATION.get(a.color)
  if (!color || !EDITIONS.has(a.editionId) || typeof a.id !== 'string' || !Array.isArray(a.anchors) || !a.anchors.length ||
    typeof a.quote !== 'string' || typeof a.note !== 'string' || typeof a.createdAt !== 'string') return null
  const anchors = a.anchors.map(placeAnchor)
  if (!anchors.every((anchor): anchor is Anchor => anchor !== null)) return null
  return { id: a.id, editionId: EDITION_ID, anchors, quote: a.quote, note: a.note, color, createdAt: a.createdAt }
}

/**
 * Parses saved state, repairing anything out of range. Annotations it cannot place and fields it does not
 * know are kept aside for encodeState. Throws on data it does not recognize, so callers can leave it untouched.
 */
export function decodeState(raw: string | null): ReaderState {
  if (!raw) return structuredClone(initialState)
  const value = JSON.parse(raw)
  if (!value || value.version !== 1) throw new Error('Unrecognized saved reading data')
  const p = value.preferences ?? {}
  const page = pages.includes(value.page) ? value.page : initialState.page
  const slices = slicesForPage(page)
  // The position must be a block printed on the saved page, and an offset inside that page's part of it.
  const slice = slices.find((s) => s.block.id === value.blockId)
  const offsetOk = slice && Number.isInteger(value.offset) && value.offset >= slice.start && value.offset < slice.end
  const answers = value.answers && typeof value.answers === 'object' && !Array.isArray(value.answers) ? value.answers : {}
  // Saves from before answers were recorded mark checks that have since been rewritten, so those show again.
  const legacy = !('answers' in value)
  const customTheme = readColors(p.customTheme)
  // Earlier builds had light and dark, which are Paper and Night now. A Custom theme with no readable colors follows the system.
  const theme: Theme = p.theme === 'light' ? 'paper' : p.theme === 'dark' ? 'night'
    : THEMES.includes(p.theme) && (p.theme !== 'custom' || customTheme) ? p.theme : 'system'
  const annotations: Annotation[] = []
  const unreadable: unknown[] = []
  for (const entry of Array.isArray(value.annotations) ? value.annotations : []) {
    const annotation = decodeAnnotation(entry)
    if (annotation) annotations.push(annotation)
    else unreadable.push(entry)
  }
  return {
    version: 1, page,
    blockId: (slice ?? slices[0]).block.id,
    offset: offsetOk ? value.offset : (slice ?? slices[0]).start,
    preferences: {
      fontSize: FONT_SIZES.includes(p.fontSize) ? p.fontSize : 20,
      theme, customTheme,
      rate: clampRate(p.rate),
      mode: ['guided', 'page', 'quiet'].includes(p.mode) ? p.mode : 'guided',
      voiceURI: typeof p.voiceURI === 'string' ? p.voiceURI : '',
      shortcuts: typeof p.shortcuts === 'boolean' ? p.shortcuts : true,
      footnotes: p.footnotes === true,
      font: READING_FONTS.includes(p.font) ? p.font : 'source-serif',
      highlightStyle: HIGHLIGHT_STYLES.includes(p.highlightStyle) ? p.highlightStyle : 'gold',
      contentsOpen: p.contentsOpen === true,
      collapseChecks: p.collapseChecks === true,
    },
    completed: !legacy && Array.isArray(value.completed) ? [...new Set<string>(value.completed.filter((s: unknown) => typeof s === 'string'))] : [],
    answers: Object.fromEntries(Object.entries(answers).filter(([, v]) => typeof v === 'string')) as Record<string, string>,
    // Highlights that overlap are one highlight, so a pile left by an earlier build comes apart in one removal.
    annotations: mergeHighlights(annotations), unreadable,
    extra: Object.fromEntries(Object.entries(value).filter(([key]) => !FIELDS.has(key))),
  }
}

/** The saved form of a state. Unknown fields and unreadable annotations go back exactly as they were read. */
export function encodeState({ unreadable, extra, ...state }: ReaderState) {
  return JSON.stringify({ ...extra, ...state, annotations: [...state.annotations, ...unreadable] })
}
