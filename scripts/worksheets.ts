import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { pageLabel, pagesOf } from '../src/core/content/page-labels.ts'
import { passagesOf } from '../src/core/content/passages.ts'
import type { Block, Section } from '../src/core/content/types.ts'

// Writes one worksheet per chapter to content/raw/worksheets/: every passage with its `covers`,
// then the text of each printed page. Check writers work from these. See content/checks/AUTHORING.md.
const generated = new URL('../src/core/content/generated/', import.meta.url)
const outDir = new URL('../content/raw/worksheets/', import.meta.url)
await mkdir(outDir, { recursive: true })

const shown = (block: Block, text = block.text) => block.kind === 'table'
  ? text.split('\n').map((row) => '| ' + row.split('|').map((cell) => cell.trim()).join(' | ') + ' |').join('\n')
  : text

for (const name of (await readdir(generated)).filter((file) => file.endsWith('.json')).sort()) {
  const section = JSON.parse(await readFile(new URL(name, generated), 'utf8')) as Section
  const block = (id: string) => section.blocks.find((b) => b.id === id)!
  const passages = passagesOf(section)
  const printed = pagesOf(section)
  const lines = [`# ${section.label ? `${section.label}: ` : ''}${section.title} (pages ${pageLabel(section.firstPage)} to ${pageLabel(section.lastPage)})`, '',
    `Section id: \`${section.id}\`. ${passages.length} passages and ${printed.length} pages, one check each.`,
    'Copy each `covers` list exactly. Quotes must match the block text character for character.', '', '# Passages', '']
  passages.forEach((covers, i) => {
    const pages = new Set(covers.flatMap((id) => [block(id).page, ...block(id).pageBreaks.map((b) => b.page)]))
    lines.push(`## Passage ${i + 1}`, '', `covers: ${JSON.stringify(covers)} (printed on page ${[...pages].map(pageLabel).join(', ')})`, '',
      ...covers.map((id) => `[${id}] ${shown(block(id))}`), '')
  })
  lines.push('# Pages', '')
  for (const page of printed) {
    lines.push(`## Page ${pageLabel(page)}`, '')
    for (const b of section.blocks) {
      const bounds = [{ at: 0, page: b.page }, ...b.pageBreaks]
      bounds.forEach((bound, i) => {
        if (bound.page !== page) return
        const end = bounds[i + 1]?.at ?? b.text.length
        const note = `${i > 0 ? ' continued' : ''}${end < b.text.length ? ' (continues on the next page)' : ''}`
        lines.push(`[${b.id}${note}] ${b.kind === 'table' ? shown(b) : b.text.slice(bound.at, end)}`)
      })
    }
    lines.push('')
  }
  await writeFile(new URL(name.replace(/\.json$/, '.md'), outDir), lines.join('\n'))
  console.log(`${name.replace(/\.json$/, '')}: ${section.blocks.length} blocks, ${passages.length} passages`)
}
