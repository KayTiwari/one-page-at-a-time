import data from './section.json'
import type { Block, Section } from './types'

export const section = data as Section
// A transcription identity, deliberately not a claim about an unverified historical edition.
export const EDITION_ID = 'how-it-works-transcription-v1'

export type PageSlice = { block: Block; page: number; start: number; end: number; continued: boolean; endsParagraph: boolean }

export function slicesForPage(book: Section, page: number): PageSlice[] {
  return book.blocks.flatMap((block) => {
    const boundaries = [{ at: 0, page: block.page }, ...block.pageBreaks]
    return boundaries.flatMap((boundary, i) => boundary.page === page ? [{
      block, page, start: boundary.at, end: boundaries[i + 1]?.at ?? block.text.length,
      continued: i > 0, endsParagraph: i === boundaries.length - 1,
    }] : [])
  })
}

export const pages = Array.from({ length: section.lastPage - section.firstPage + 1 }, (_, i) => section.firstPage + i)

/** A quote as a reader sees it. In table text, cells end at | and rows at line breaks, so cells read as "a / b". */
export function readableQuote(text: string) {
  return text.replace(/(^|\n)[ \t]*\|[ \t]*/g, '$1').replace(/[ \t]*\|[ \t]*(?=\n|$)/g, '').replace(/[ \t]*\|[ \t]*/g, ' / ')
}
