export type BlockKind = 'paragraph' | 'step' | 'item' | 'table' | 'verse'

/** A half-open character range [start, end) inside a block's text. */
export type Range = { start: number; end: number }

export type PageBreak = {
  /** Character offset in the block's text where the printed page begins. */
  at: number
  page: number
}

export type TableCell = Range & { row: number; col: number }

/** A footnote: where its asterisk is printed in the block's text, and what it says. It is not part of `text`. */
export type Note = { at: number; text: string }

export type Block = {
  /**
   * `${page}.${n}`: the nth block that starts on that printed page, with the page as printed
   * ("58.1", "xxiii.2"). Stays stable across typo fixes, so questions and saved progress can key on it.
   */
  id: string
  kind: BlockKind
  /** Printed page the block starts on. Front matter pages are the numbers below 1: see page-labels.ts. */
  page: number
  /** Plain text. This is also exactly what narration speaks. Verse and table rows are separated by line breaks. */
  text: string
  /** Step number or item letter as printed, e.g. "1." or "(a)". */
  label?: string
  /** Italic runs. */
  emphasis: Range[]
  /** Printed pages that begin partway through this block. */
  pageBreaks: PageBreak[]
  /** Table blocks only. Row 0 is the header row. */
  cells?: TableCell[]
  /** Footnotes whose asterisks fall in this block, in order. */
  notes?: Note[]
}

/** One chapter, foreword, or story. Page numbers are unique across the book, so block ids are too. */
export type Section = {
  id: string
  /** e.g. "Chapter 5". Empty where the book prints only a title. */
  label: string
  title: string
  /** The part of the book it belongs to, as Contents heads it: "Front matter", "Chapters". */
  group: string
  firstPage: number
  lastPage: number
  blocks: Block[]
}
