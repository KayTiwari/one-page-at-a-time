#!/usr/bin/env node
// Drafts a content/source text file from the sobrietyclock.com page-by-page
// transcription of the 1939 first edition.
//
//   node scripts/fetch-pages.mjs 58 71 content/raw/how-it-works.draft.txt
//
// The draft always needs a hand pass before it replaces anything in
// content/source: the transcription turns em-dashes into hyphens, drops
// italics, and loses some list numbering. See docs/content-source.md.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const [from, to, outFile] = process.argv.slice(2)
if (!from || !to || !outFile) {
  console.error('usage: node scripts/fetch-pages.mjs <fromPage> <toPage> <outFile>')
  process.exit(1)
}

const RAW_DIR = 'content/raw'
const SOURCE = (page) => `https://sobrietyclock.com/origins/p/${page}`

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#039': "'" }
const decode = (s) =>
  s.replace(/&(#?\w+);/g, (m, name) => {
    if (name in ENTITIES) return ENTITIES[name]
    if (name.startsWith('#x')) return String.fromCodePoint(parseInt(name.slice(2), 16))
    if (name.startsWith('#')) return String.fromCodePoint(parseInt(name.slice(1), 10))
    return m
  })

const clean = (html) =>
  decode(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim()

async function loadPage(page) {
  const cached = join(RAW_DIR, `p${page}.html`)
  try {
    return await readFile(cached, 'utf8')
  } catch {
    const res = await fetch(SOURCE(page), { headers: { 'user-agent': 'big-book-reader content import' } })
    if (!res.ok) throw new Error(`page ${page}: HTTP ${res.status}`)
    const html = await res.text()
    await mkdir(RAW_DIR, { recursive: true })
    await writeFile(cached, html)
    return html
  }
}

function parsePage(html) {
  const article = html.match(/<article[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? ''
  const label = article.match(/<div class="chap-label">([\s\S]*?)<\/div>/)?.[1]
  const title = article.match(/<h2>([\s\S]*?)<\/h2>/)?.[1]
  const body = article.match(/<div class="body">([\s\S]*?)<\/div>/)?.[1] ?? ''
  const paragraphs = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => clean(m[1]))
  return { label: label && clean(label), title: title && clean(title), paragraphs }
}

const ENDS_SENTENCE = /[.!?:;)"'”’]$/
const lines = []
for (let page = Number(from); page <= Number(to); page++) {
  const { label, title, paragraphs } = parsePage(await loadPage(page))
  const continues = lines.length > 0 && paragraphs.length > 0 && !ENDS_SENTENCE.test(lines.at(-1))
  if (title) lines.push('', `# ${label ?? ''} | ${title}`)
  if (continues) lines.push(`@page ${page}`)
  else lines.push('', `@page ${page}`, '')
  paragraphs.forEach((p, i) => {
    if (i > 0) lines.push('')
    lines.push(p)
  })
}

await mkdir(dirname(outFile), { recursive: true })
await writeFile(outFile, lines.join('\n').trim() + '\n')
console.log(`wrote ${outFile}`)
