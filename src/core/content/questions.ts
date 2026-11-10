import { checkFiles } from './generated'
import { pageFromLabel, pageLabel, pagesOf } from './page-labels'
import { book } from './pages'
import type { Block, Range, Section } from './types'

/** A check as the reader shows it. */
export type Question = {
  /** `paragraph:${blockId}` or `page:${page}`, with the page as printed. Saved completion uses these ids. */
  id: string
  prompt: string
  options: string[]
  answer: number
  explanation: string
  /** The supporting line, highlighted in the text once the reader answers. */
  quote?: Range & { blockId: string }
}

/** Authored data, see content/checks/AUTHORING.md. */
type Authored = { prompt: string; options: string[]; answer: number; explanation: string; quote?: string }
export type ParagraphCheck = Authored & { covers: string[] }
/** `page` is the number as printed: 58, or "xxiii" in the front matter. */
export type PageCheck = Authored & { page: number | string }
export type CheckFile = { section: string; paragraphs: ParagraphCheck[]; pages: PageCheck[] }

export type Checks = {
  /** Keyed by the id of the passage's last block, where the check appears. */
  paragraphs: Record<string, Question>
  pages: Record<number, Question>
}

/** The part of a block printed on `page`, if any. */
function pageRange(block: Block, page: number): Range | null {
  const bounds = [{ at: 0, page: block.page }, ...block.pageBreaks]
  const i = bounds.findIndex((b) => b.page === page)
  return i < 0 ? null : { start: bounds[i].at, end: bounds[i + 1]?.at ?? block.text.length }
}

function findQuote(quote: string, places: { block: Block; range: Range }[], where: string) {
  for (const { block, range } of places) {
    const at = block.text.slice(range.start, range.end).indexOf(quote)
    if (at >= 0) return { blockId: block.id, start: range.start + at, end: range.start + at + quote.length }
  }
  throw new Error(`${where}: quote not found verbatim in its text: "${quote}"`)
}

function question(id: string, authored: Authored, where: string, places: { block: Block; range: Range }[]): Question {
  const { prompt, options, answer, explanation, quote } = authored
  if (!prompt?.trim() || !explanation?.trim()) throw new Error(`${where}: prompt and explanation are required`)
  if (!Array.isArray(options) || options.length < 2 || options.length > 4 || options.some((o) => !o?.trim())) {
    throw new Error(`${where}: needs two to four non-empty options`)
  }
  if (new Set(options).size !== options.length) throw new Error(`${where}: options repeat`)
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) throw new Error(`${where}: answer out of range`)
  return { id, prompt, options, answer, explanation, ...(quote ? { quote: findQuote(quote, places, where) } : {}) }
}

/** Validates one section's authored checks against its parsed text. Throws on anything that would misplace a check. */
export function loadChecks(section: Section, file: CheckFile): Checks {
  if (file.section !== section.id) throw new Error(`Checks are for "${file.section}", text is "${section.id}"`)
  const order = new Map(section.blocks.map((b, i) => [b.id, i]))
  const covered = new Set<string>()
  const paragraphs: Checks['paragraphs'] = {}
  for (const check of file.paragraphs) {
    const where = `Check covering ${check.covers?.join(', ')}`
    if (!check.covers?.length) throw new Error('A paragraph check covers no blocks')
    const blocks = check.covers.map((id) => {
      const block = section.blocks.find((b) => b.id === id)
      if (!block) throw new Error(`${where}: unknown block ${id}`)
      if (covered.has(id)) throw new Error(`${where}: block ${id} already has a check`)
      covered.add(id)
      return block
    })
    blocks.forEach((b, i) => {
      if (i > 0 && order.get(b.id) !== order.get(blocks[i - 1].id)! + 1) throw new Error(`${where}: blocks are not consecutive`)
    })
    const after = blocks.at(-1)!.id
    paragraphs[after] = question(`paragraph:${after}`, check, where,
      blocks.map((block) => ({ block, range: { start: 0, end: block.text.length } })))
  }
  const missing = section.blocks.filter((b) => !covered.has(b.id)).map((b) => b.id)
  if (missing.length) throw new Error(`Blocks without a paragraph check: ${missing.join(', ')}`)

  const pages: Checks['pages'] = {}
  const printed = pagesOf(section)
  for (const check of file.pages) {
    const where = `Page ${check.page} check`
    const page = pageFromLabel(String(check.page))
    if (page === undefined || !printed.includes(page)) throw new Error(`${where}: page outside this section`)
    if (pages[page]) throw new Error(`${where}: page has two checks`)
    const places = section.blocks.flatMap((block) => {
      const range = pageRange(block, page)
      return range ? [{ block, range }] : []
    })
    pages[page] = question(`page:${pageLabel(page)}`, check, where, places)
  }
  for (const page of printed) {
    if (!pages[page]) throw new Error(`Page ${pageLabel(page)} has no page check`)
  }
  return { paragraphs, pages }
}

const loaded = checkFiles.map((file) => {
  const section = book.find((s) => s.id === file.section)
  if (!section) throw new Error(`Checks are for "${file.section}", which is not a section of the book`)
  return loadChecks(section, file)
})

/** Ids of the sections whose checks are written. */
export const sectionsWithChecks = new Set(checkFiles.map((file) => file.section))

/** Paragraph checks by the id of the block they follow. Blocks inside a longer passage have none. */
export const paragraphQuestions: Record<string, Question> = Object.assign({}, ...loaded.map((checks) => checks.paragraphs))

const pageQuestions: Record<number, Question> = Object.assign({}, ...loaded.map((checks) => checks.pages))
/** The check for a printed page, when its chapter has checks. */
export function pageQuestion(page: number | undefined): Question | undefined {
  return page === undefined ? undefined : pageQuestions[page]
}
