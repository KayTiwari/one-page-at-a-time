import type { Block, PageBreak, Range, Section, TableCell } from './types.ts'

/** Parse the canonical transcription without losing original paragraph/page boundaries. */
export function parseSource(source: string): Section {
  const blocks: Block[] = []
  const counts = new Map<number, number>()
  let page = 0
  let blockPage = 0
  let lines: string[] = []
  let breaks: PageBreak[] = []
  // Inside @table or @verse, lines keep their breaks and blank lines do not end the block.
  let mode: 'text' | 'table' | 'verse' = 'text'
  let title = ''
  let label = ''
  let id = ''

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
    const step = mode === 'text' ? text.match(/^(\d+\.)\s/) : null
    const item = mode === 'text' ? text.match(/^(\([a-z]\))\s/) : null
    blocks.push({
      id: `${blockPage}.${n}`, page: blockPage, text,
      kind: mode !== 'text' ? mode : step ? 'step' : item ? 'item' : 'paragraph',
      ...(step || item ? { label: (step || item)![1] } : {}),
      emphasis, pageBreaks, ...(mode === 'table' ? { cells } : {}),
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
    } else if (line === '@table' || line === '@verse') { flush(); mode = line === '@table' ? 'table' : 'verse' }
    else if (line === '@end') { flush(); mode = 'text' }
    else if (!line.trim()) { if (mode === 'text') flush() }
    else {
      if (mode === 'text' && /^(?:\d+\.|\([a-z]\))\s/.test(line)) flush()
      if (!lines.length) blockPage = page
      lines.push(line.trim())
    }
  }
  flush()
  if (!title || !id || !blocks.length || !blocks[0].page) throw new Error('Missing section metadata or text')
  return { id, label, title, firstPage: blocks[0].page, lastPage: page, blocks }
}
