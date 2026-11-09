import type { Block, PageBreak, Range, Section, TableCell } from './types.ts'

/** Parse the canonical transcription without losing original paragraph/page boundaries. */
export function parseSource(source: string): Section {
  const blocks: Block[] = []
  const counts = new Map<number, number>()
  let page = 0
  let blockPage = 0
  let lines: string[] = []
  let breaks: PageBreak[] = []
  let table = false
  let title = ''
  let label = ''
  let id = ''

  function flush() {
    if (!lines.length) return
    const raw = lines.join(table ? '\n' : ' ')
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
    const cells: TableCell[] = []
    if (table) {
      let offset = 0
      text.split('\n').forEach((rowText, row) => {
        rowText.split('|').forEach((cell, col) => {
          cells.push({ row, col, start: offset, end: offset + cell.length })
          offset += cell.length + 1
        })
      })
    }
    const step = text.match(/^(\d+\.)\s/)
    const item = text.match(/^(\([a-z]\))\s/)
    blocks.push({
      id: `${blockPage}.${n}`, page: blockPage, text,
      kind: table ? 'table' : step ? 'step' : item ? 'item' : 'paragraph',
      ...(step || item ? { label: (step || item)![1] } : {}),
      emphasis, pageBreaks, ...(table ? { cells } : {}),
    })
    lines = []
    breaks = []
  }

  for (const line of source.split(/\r?\n/)) {
    if (line.startsWith('# ')) {
      const parts = line.slice(2).split('|').map((part) => part.trim())
      ;[label, title] = parts
    } else if (line.startsWith('@id ')) id = line.slice(4).trim()
    else if (line.startsWith('@page ')) {
      page = Number(line.slice(6))
      if (!Number.isInteger(page) || page < 1) throw new Error(`Invalid page marker: ${line}`)
      if (lines.length) breaks.push({ at: lines.join(' ').length + 1, page })
    } else if (line === '@table') { flush(); table = true }
    else if (line === '@end') { flush(); table = false }
    else if (!line.trim()) { if (!table) flush() }
    else {
      if (!table && /^(?:\d+\.|\([a-z]\))\s/.test(line)) flush()
      if (!lines.length) blockPage = page
      lines.push(line.trim())
    }
  }
  flush()
  if (!title || !id || !blocks.length || !blocks[0].page) throw new Error('Missing section metadata or text')
  return { id, label, title, firstPage: blocks[0].page, lastPage: page, blocks }
}
