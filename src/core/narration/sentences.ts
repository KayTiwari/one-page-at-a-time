/** A half-open character range [start, end). */
export type TextRange = { start: number; end: number }

const TERMINAL = '.!?…'
const CLOSERS = '”’"\')]}»'
// A period after one of these never ends a sentence.
const TITLES = new Set(['mr', 'mrs', 'ms', 'messrs', 'dr', 'prof', 'rev', 'fr', 'st', 'mt', 'jr', 'sr', 'vs'])
const LABEL = /^\s*(?:\d{1,3}\.|\([a-z\d]{1,4}\))\s+/i
const isGap = (char: string) => char === '|' || /\s/.test(char)

/** Swaps table separators and line breaks one for one, so voice offsets still match the original text. */
export function speechText(text: string) {
  return text.replace(/[|\n\r\t]/g, (char) => (char === '|' ? ',' : ' '))
}

/** The part of a range that is read aloud, without surrounding whitespace or table separators. */
export function trimRange(text: string, { start, end }: TextRange): TextRange {
  while (start < end && isGap(text[start])) start++
  while (end > start && isGap(text[end - 1])) end--
  return { start, end }
}

function isAbbreviation(text: string, dot: number) {
  let from = dot
  while (from > 0 && /[\p{L}\p{N}.]/u.test(text[from - 1])) from--
  const word = text.slice(from, dot)
  // Titles, dotted forms such as e.g., i.e., and A.A., and initials such as the W. in "Bill W."
  return TITLES.has(word.toLowerCase()) || /^(?:\p{L}\.)+\p{L}$/u.test(word) || (/^\p{Lu}$/u.test(word) && word !== 'I')
}

function sentences(text: string): TextRange[] {
  const spans: TextRange[] = []
  const has = (set: string, i: number) => i < text.length && set.includes(text[i])
  const skip = (i: number) => { while (i < text.length && isGap(text[i])) i++; return i }
  const close = (end: number) => {
    const span = trimRange(text, { start, end })
    if (span.end > span.start) spans.push(span)
  }
  let start = skip(0)
  // A leading "1. " or "(a) " belongs to the first sentence.
  let i = Math.max(start, LABEL.exec(text)?.[0].length ?? 0)
  while (i < text.length) {
    const char = text[i]
    if (char === '\n' || char === '\r') { close(i); i = start = skip(i); continue }
    if (!TERMINAL.includes(char)) { i++; continue }
    let end = i + 1
    while (has(TERMINAL, end)) end++
    const dot = end === i + 1 && char === '.'
    while (has(CLOSERS, end)) end++
    const next = skip(end)
    // A sentence ends at a space, before a word that does not start in lowercase. Em-dashes never end one.
    const boundary = (end === text.length || /\s/.test(text[end])) && !/\p{Ll}/u.test(text[next] ?? '') && !(dot && isAbbreviation(text, i))
    if (boundary) { close(end); start = next }
    i = boundary ? next : end
  }
  close(text.length)
  return spans
}

function splitLong(text: string, span: TextRange, max: number): TextRange[] {
  const pieces: TextRange[] = []
  let { start } = span
  while (span.end - start > max) {
    let cut = 0
    for (let i = start + max - 1; i > start && !cut; i--) {
      if (text[i] === '\u2014' || (';:,|'.includes(text[i]) && /\s/.test(text[i + 1]))) cut = i + 1
    }
    for (let i = start + max; i > start && !cut; i--) if (/\s/.test(text[i])) cut = i
    if (!cut) break
    pieces.push(trimRange(text, { start, end: cut }))
    start = trimRange(text, { start: cut, end: span.end }).start
  }
  pieces.push({ start, end: span.end })
  return pieces
}

/**
 * Sentence ranges that cover the text in order. Whitespace and table separators after a sentence
 * belong to it, and line breaks always end one. A sentence longer than maxLength is split after
 * the last semicolon, colon, comma, or em-dash before the limit, or at the last space.
 */
export function sentenceRanges(text: string, maxLength = 220): TextRange[] {
  const pieces = sentences(text).flatMap((span) => splitLong(text, span, maxLength))
  if (!pieces.length) return text ? [{ start: 0, end: text.length }] : []
  return pieces.map((piece, i) => ({ start: i ? piece.start : 0, end: pieces[i + 1]?.start ?? text.length }))
}

/**
 * The sentence, or part of a long sentence, that contains offset `at`, without surrounding whitespace or
 * table separators. Whitespace after a sentence belongs to it, as in sentenceRanges.
 */
export function sentenceAt(text: string, at: number): TextRange {
  return trimRange(text, sentenceRanges(text).find((range) => at >= range.start && at < range.end) ?? { start: at, end: text.length })
}

/**
 * Where reading goes to from offset `at` when the reader skips by a sentence: the start of the next sentence, or
 * for `-1` the start of this one, and once reading is already at that start, of the one before. Null at either
 * end of the text.
 */
export function skipSentence(text: string, at: number, delta: -1 | 1): number | null {
  const ranges = sentenceRanges(text)
  const i = ranges.findIndex((range) => at >= range.start && at < range.end)
  if (i < 0) return null
  const starts = ranges.map((range) => trimRange(text, range).start)
  if (delta > 0) return starts[i + 1] ?? null
  return at > starts[i] ? starts[i] : starts[i - 1] ?? null
}
