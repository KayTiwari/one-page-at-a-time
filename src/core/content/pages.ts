import { sections } from './generated'
import type { Block, Section } from './types'

/** The book: every chapter in reading order. Page numbers are unique across it, so block ids are too. */
export const book = sections
export const blocks: Block[] = book.flatMap((section) => section.blocks)
export const pages: number[] = book.flatMap((section) =>
  Array.from({ length: section.lastPage - section.firstPage + 1 }, (_, i) => section.firstPage + i))
export const firstPage = pages[0]
export const lastPage = pages[pages.length - 1]

/** Identity of the text that highlights are anchored to. */
export const EDITION_ID = 'basic-text-v1'
/** The id from the build that held How It Works alone. Its highlights still fit this text. */
export const EARLIER_EDITION_IDS = ['how-it-works-transcription-v1']

const order = new Map(blocks.map((block, i) => [block.id, i]))
/** Position of a block in the book, or -1. */
export const blockIndex = (id: string) => order.get(id) ?? -1
export const blockById = (id: string): Block | undefined => blocks[blockIndex(id)]
export const sectionOf = (page: number): Section | undefined => book.find((section) => page >= section.firstPage && page <= section.lastPage)

export type PageSlice = { block: Block; page: number; start: number; end: number; continued: boolean; endsParagraph: boolean }

/** The parts of a section's blocks printed on one page. */
export function slicesOf(section: Section, page: number): PageSlice[] {
  return section.blocks.flatMap((block) => {
    const boundaries = [{ at: 0, page: block.page }, ...block.pageBreaks]
    return boundaries.flatMap((boundary, i) => boundary.page === page ? [{
      block, page, start: boundary.at, end: boundaries[i + 1]?.at ?? block.text.length,
      continued: i > 0, endsParagraph: i === boundaries.length - 1,
    }] : [])
  })
}

const sliced = new Map<number, PageSlice[]>()
/** What is printed on a page of the book. Empty for a page the book does not have. */
export function slicesForPage(page: number): PageSlice[] {
  let slices = sliced.get(page)
  if (!slices) {
    const section = sectionOf(page)
    slices = section ? slicesOf(section, page) : []
    sliced.set(page, slices)
  }
  return slices
}

/** The printed page an offset in a block falls on. */
export function pageAt(blockId: string, offset: number) {
  const block = blockById(blockId)!
  return block.pageBreaks.findLast((b) => b.at <= offset)?.page ?? block.page
}

/** A quote as a reader sees it. In table text, cells end at | and rows at line breaks, so cells read as "a / b". */
export function readableQuote(text: string) {
  return text.replace(/(^|\n)[ \t]*\|[ \t]*/g, '$1').replace(/[ \t]*\|[ \t]*(?=\n|$)/g, '').replace(/[ \t]*\|[ \t]*/g, ' / ')
}
