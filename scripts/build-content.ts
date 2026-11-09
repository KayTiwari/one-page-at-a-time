import { readFile, writeFile } from 'node:fs/promises'
import { parseSource } from '../src/core/content/parse.ts'

const source = await readFile(new URL('../content/source/05-how-it-works.txt', import.meta.url), 'utf8')
const section = parseSource(source)
await writeFile(new URL('../src/core/content/section.json', import.meta.url), JSON.stringify(section, null, 2) + '\n')
console.log(`Prepared ${section.blocks.length} blocks, pages ${section.firstPage} to ${section.lastPage}.`)
