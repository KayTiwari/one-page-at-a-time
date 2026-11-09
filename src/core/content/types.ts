export type BlockKind = 'paragraph' | 'step' | 'item' | 'table' | 'verse'

/** A half-open character range [start, end) inside a block's text. */
export type Range = { start: number; end: number }

export type PageBreak = {
  /** Character offset in the block's text where the printed page begins. */
  at: number
  page: number
}

export type TableCell = Range & { row: number; col: number }

export type Block = {
  /**
   * `${page}.${n}`: the nth block that starts on that printed page. Stays
   * stable across typo fixes, so questions and saved progress can key on it.
   */
  id: string
  kind: BlockKind
  /** Printed page the block starts on. */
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
}

/** One chapter. Page numbers are unique across the book, so block ids are too. */
export type Section = {
  id: string
  /** e.g. "Chapter 5" */
  label: string
  title: string
  firstPage: number
  lastPage: number
  blocks: Block[]
}
