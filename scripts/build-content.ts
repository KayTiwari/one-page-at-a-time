import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { parseSource } from '../src/core/content/parse.ts'

// Parses every content/source/NN-slug.txt into src/core/content/generated/, and writes the index that
// imports each section together with its checks from content/checks/, when that chapter has them.
const sourceDir = new URL('../content/source/', import.meta.url)
const checksDir = new URL('../content/checks/', import.meta.url)
const outDir = new URL('../src/core/content/generated/', import.meta.url)

const files = (await readdir(sourceDir)).filter((name) => /^\d+-.+\.txt$/.test(name)).sort()
const checkFiles = new Set(await readdir(checksDir))
await rm(outDir, { recursive: true, force: true })
await mkdir(outDir, { recursive: true })

const imports: string[] = []
const sections: string[] = []
const checks: string[] = []
let blocks = 0
for (const [i, name] of files.entries()) {
  const section = parseSource(await readFile(new URL(name, sourceDir), 'utf8'))
  const base = name.replace(/\.txt$/, '')
  await writeFile(new URL(`${base}.json`, outDir), JSON.stringify(section, null, 1) + '\n')
  imports.push(`import section${i} from './${base}.json'`)
  sections.push(`section${i}`)
  if (checkFiles.has(`${section.id}.json`)) {
    imports.push(`import checks${i} from '../../../../content/checks/${section.id}.json'`)
    checks.push(`checks${i}`)
  }
  blocks += section.blocks.length
}
await writeFile(new URL('index.ts', outDir), [
  '// Written by scripts/build-content.ts. Do not edit.',
  ...imports,
  "import type { CheckFile } from '../questions'",
  "import type { Section } from '../types'",
  '',
  `export const sections = [${sections.join(', ')}] as Section[]`,
  `export const checkFiles = [${checks.join(', ')}] as CheckFile[]`,
  '',
].join('\n'))
console.log(`Prepared ${files.length} sections, ${blocks} blocks, ${checks.length} with checks.`)
