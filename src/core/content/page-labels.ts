import type { Section } from './types.ts'

// The front matter is numbered in roman numerals. Inside the app those pages are the numbers below 1,
// so that every page of the book sorts in reading order: xi is -989 and xxx is -970.
const FRONT = 1000
const NUMERALS: [number, string][] = [[100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]

function roman(value: number) {
  let out = ''
  for (const [amount, letters] of NUMERALS) {
    while (value >= amount) {
      out += letters
      value -= amount
    }
  }
  return out
}

const byNumeral = new Map(Array.from({ length: FRONT - 1 }, (_, i) => [roman(i + 1), i + 1 - FRONT]))

/** A page number as printed: "58", or "xxiii" in the front matter. */
export const pageLabel = (page: number) => page > 0 ? String(page) : roman(page + FRONT)

/** The page a printed number names, or undefined when the text is not a page number. */
export const pageFromLabel = (label: string): number | undefined =>
  /^[1-9]\d*$/.test(label) ? Number(label) : byNumeral.get(label)

/** The printed pages a section has text on, in order. */
export const pagesOf = (section: Section): number[] =>
  [...new Set(section.blocks.flatMap((block) => [block.page, ...block.pageBreaks.map((b) => b.page)]))].sort((a, b) => a - b)
