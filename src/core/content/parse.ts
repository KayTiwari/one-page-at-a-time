import { pageFromLabel, pageLabel } from './page-labels.ts'
import type { Block, Note, PageBreak, Range, Section, TableCell } from './types.ts'

/** Sections without an @group line are chapters of the basic text. */
export const DEFAULT_GROUP = 'Chapters'

/** Parse the canonical transcription without losing original paragraph/page boundaries. */
export function parseSource(source: string): Section {
  const blocks: Block[] = []
  const counts = new Map<number, number>()
  let page: number | undefined
  let blockPage = 0
  let lines: string[] = []
  let breaks: PageBreak[] = []
  // Footnotes of the block being read: the words the asterisk follows, and the note.
  let footnotes: { after: string; text: string }[] = []
  // Inside @table or @verse, lines keep their breaks and blank lines do not end the block.
  let mode: 'text' | 'table' | 'verse' = 'text'
  let title = ''
  let label = ''
  let id = ''
  let group = DEFAULT_GROUP

  function flush() {
    if (!lines.length) return
    const raw = lines.join(mode === 'text' ? ' ' : '\n')
    const emphasis: Range[] = []
    let text = ''
    let italicStart: number | null = null
    for (const char of raw) {
      if (char === '_') {
        if (italicStart === null) italicStart = text.length
        else { emphasis.push({ start: italicStart, end: text.length }); italicStart = null }
      } else text += char
    }
    const pageBreaks = breaks.map(({ at, page }) => ({ at: raw.slice(0, at).replaceAll('_', '').length, page }))
    const n = (counts.get(blockPage) ?? 0) + 1
    counts.set(blockPage, n)
    const blockId = `${pageLabel(blockPage)}.${n}`
    const cells: TableCell[] = []
    if (mode === 'table') {
      let offset = 0
      text.split('\n').forEach((rowText, row) => {
        rowText.split('|').forEach((cell, col) => {
          cells.push({ row, col, start: offset, end: offset + cell.length })
          offset += cell.length + 1
        })
      })
    }
    const notes: Note[] = footnotes.map(({ after, text: note }) => {
      const at = text.indexOf(after)
      if (at < 0 || text.indexOf(after, at + 1) >= 0) throw new Error(`Block ${blockId}: a footnote must follow words that appear once in it: "${after}"`)
      return { at: at + after.length, text: note }
    }).sort((a, b) => a.at - b.at)
    const step = mode === 'text' ? text.match(/^(\d+\.)\s/) : null
    const item = mode === 'text' ? text.match(/^(\([a-z]\))\s/) : null
    blocks.push({
      id: blockId, page: blockPage, text,
      kind: mode !== 'text' ? mode : step ? 'step' : item ? 'item' : 'paragraph',
      ...(step || item ? { label: (step || item)![1] } : {}),
      emphasis, pageBreaks, ...(mode === 'table' ? { cells } : {}), ...(notes.length ? { notes } : {}),
    })
    lines = []
    breaks = []
    footnotes = []
  }

  for (const line of source.split(/\r?\n/)) {
    if (line.startsWith('# ')) {
      const parts = line.slice(2).split('|').map((part) => part.trim())
      ;[label, title] = parts
    } else if (line.startsWith('@id ')) id = line.slice(4).trim()
    else if (line.startsWith('@group ')) group = line.slice(7).trim()
    else if (line.startsWith('@page ')) {
      const next = pageFromLabel(line.slice(6).trim())
      if (next === undefined || (page !== undefined && next <= page)) throw new Error(`Invalid page marker: ${line}`)
      page = next
      if (lines.length) breaks.push({ at: lines.join(' ').length + 1, page })
    } else if (line.startsWith('@note ')) {
      // "@note <words the asterisk follows> | <the note>", on the line after its paragraph.
      const [after, ...rest] = line.slice(6).split('|')
      if (!lines.length || mode !== 'text' || !after.trim() || !rest.join('|').trim()) throw new Error(`Misplaced footnote: ${line}`)
      footnotes.push({ after: after.trim(), text: rest.join('|').trim() })
    } else if (line === '@table' || line === '@verse') { flush(); mode = line === '@table' ? 'table' : 'verse' }
    else if (line === '@end') { flush(); mode = 'text' }
    else if (!line.trim()) { if (mode === 'text') flush() }
    else {
      if (page === undefined) throw new Error('Text before the first page marker')
      if (mode === 'text' && /^(?:\d+\.|\([a-z]\))\s/.test(line)) flush()
      if (!lines.length) blockPage = page
      lines.push(line.trim())
    }
  }
  flush()
  if (!title || !id || !blocks.length || page === undefined) throw new Error('Missing section metadata or text')
  return { id, label, title, group, firstPage: blocks[0].page, lastPage: page, blocks }
}
