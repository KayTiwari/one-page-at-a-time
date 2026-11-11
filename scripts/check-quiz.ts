import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { pageFromLabel } from '../src/core/content/page-labels.ts'
import type { CheckFile, PageCheck, ParagraphCheck } from '../src/core/content/questions.ts'
import type { Block, Section } from '../src/core/content/types.ts'

// The second reader's blind pass over a chapter's checks. See content/checks/AUTHORING.md.
//
//   node --experimental-strip-types scripts/check-quiz.ts quiz <section id> [round]
//   node --experimental-strip-types scripts/check-quiz.ts compare <section id> [round]
//
// `quiz` writes content/raw/review/<id>.quiz<round>.md: every passage and page with its question and
// options and no answer key, plus an answer sheet to fill in. Round 1 covers every check. A later round
// covers only the checks whose prompt, options, or key changed since the round before.
// `compare` sets the filled answer sheet against the key and prints every disagreement, flag, and note.
// The checks are read from content/checks/drafts/<id>.json, or from content/checks/<id>.json once published.

type Answer = { item: string; pick: number | null; also: number | null; note: string }
type Sheet = { section: string; round: number; answers: Answer[] }

const [mode, id, roundArg] = process.argv.slice(2)
const round = Number(roundArg ?? 1)
if (!['quiz', 'compare'].includes(mode) || !id || !Number.isInteger(round) || round < 1) {
  console.error('usage: check-quiz.ts quiz|compare <section id> [round]')
  process.exit(2)
}

const root = new URL('../', import.meta.url)
const reviewDir = new URL('content/raw/review/', root)
const generated = new URL('src/core/content/generated/', root)
const draft = new URL(`content/checks/drafts/${id}.json`, root)
const checksUrl = existsSync(draft) ? draft : new URL(`content/checks/${id}.json`, root)

const readJson = async <T>(url: URL) => JSON.parse(await readFile(url, 'utf8')) as T
let section: Section | undefined
for (const name of (await readdir(generated)).filter((file) => file.endsWith('.json'))) {
  const candidate = await readJson<Section>(new URL(name, generated))
  if (candidate.id === id) section = candidate
}
if (!section) {
  console.error(`"${id}" is not a section id`)
  process.exit(2)
}
const file = await readJson<CheckFile>(checksUrl)
const blockOf = (blockId: string) => section!.blocks.find((b) => b.id === blockId)!

const shown = (block: Block, text = block.text) => block.kind === 'table'
  ? text.split('\n').map((row) => '| ' + row.split('|').map((cell) => cell.trim()).join(' | ') + ' |').join('\n')
  : text

/** The text printed on one page, block by block. */
function pageText(page: number) {
  const lines: string[] = []
  for (const block of section!.blocks) {
    const bounds = [{ at: 0, page: block.page }, ...block.pageBreaks]
    bounds.forEach((bound, i) => {
      if (bound.page !== page) return
      const end = bounds[i + 1]?.at ?? block.text.length
      lines.push(`[${block.id}] ${block.kind === 'table' ? shown(block) : block.text.slice(bound.at, end)}`)
    })
  }
  return lines
}

type Item = { item: string; check: ParagraphCheck | PageCheck; text: string[] }
const items: Item[] = [
  ...file.paragraphs.map((check) => ({ item: check.covers.join('+'), check, text: check.covers.map((b) => `[${b}] ${shown(blockOf(b))}`) })),
  ...file.pages.map((check) => ({ item: `page ${check.page}`, check, text: pageText(pageFromLabel(String(check.page))!) })),
]
const print = ({ check }: Item) => JSON.stringify([check.prompt, check.options, check.answer])
const tag = round === 1 ? '' : String(round)
const quizUrl = new URL(`${id}.quiz${tag}.md`, reviewDir)
const sheetUrl = new URL(`${id}.answers${tag}.json`, reviewDir)
const snapshotUrl = (n: number) => new URL(`${id}.round${n}.json`, reviewDir)

if (mode === 'quiz') {
  await mkdir(reviewDir, { recursive: true })
  let asked = items
  if (round > 1) {
    const before = await readJson<Record<string, string>>(snapshotUrl(round - 1))
    asked = items.filter((entry) => before[entry.item] !== print(entry))
  }
  await writeFile(snapshotUrl(round), JSON.stringify(Object.fromEntries(items.map((entry) => [entry.item, print(entry)])), null, 1))
  const lines = [`# Blind read: ${[section.label, section.title].filter(Boolean).join(', ')}`, '',
    `${asked.length} questions. Answer each one from the text printed above it and nothing else.`, '']
  for (const entry of asked) {
    lines.push(`## ${entry.item.startsWith('page') ? `Page ${entry.item.slice(5)}` : `Passage ${entry.item}`}`, '', ...entry.text, '',
      `Question: ${entry.check.prompt}`, ...entry.check.options.map((option, i) => `  ${i}. ${option}`), '')
  }
  await writeFile(quizUrl, lines.join('\n'))
  const sheet: Sheet = { section: id, round, answers: asked.map((entry) => ({ item: entry.item, pick: null, also: null, note: '' })) }
  await writeFile(sheetUrl, JSON.stringify(sheet, null, 1) + '\n')
  console.log(`${asked.length} of ${items.length} checks asked\nquiz:   ${quizUrl.pathname}\nanswers: ${sheetUrl.pathname}`)
} else {
  const sheet = await readJson<Sheet>(sheetUrl)
  const byItem = new Map(items.map((entry) => [entry.item, entry]))
  const counts = { agree: 0, disagree: 0, flagged: 0, noted: 0, unanswered: 0, changed: 0 }
  const snapshot = await readJson<Record<string, string>>(snapshotUrl(round))
  for (const answer of sheet.answers) {
    const entry = byItem.get(answer.item)
    if (!entry) {
      console.log(`\n[unknown item] ${answer.item}`)
      continue
    }
    const { check } = entry
    const valid = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < check.options.length
    const changed = snapshot[answer.item] !== print(entry)
    const flagged = valid(answer.also) && answer.also !== answer.pick
    let verdict = ''
    if (changed) verdict = 'CHANGED SINCE THE QUIZ'
    else if (!valid(answer.pick)) verdict = 'UNANSWERED'
    else if (answer.pick !== check.answer) verdict = 'DISAGREE'
    else if (flagged) verdict = 'FLAGGED'
    else if (answer.note?.trim()) verdict = 'NOTE'
    if (changed) counts.changed++
    else if (!valid(answer.pick)) counts.unanswered++
    else if (answer.pick !== check.answer) counts.disagree++
    else counts.agree++
    if (!changed && flagged) counts.flagged++
    if (verdict === 'NOTE') counts.noted++
    if (!verdict) continue
    console.log(`\n[${verdict}] ${answer.item}\n  ${check.prompt}`)
    check.options.forEach((option, i) => {
      const marks = [i === check.answer ? 'key' : '', i === answer.pick ? 'reader' : '', flagged && i === answer.also ? 'also defensible' : ''].filter(Boolean)
      console.log(`    ${i}. ${option}${marks.length ? `   <- ${marks.join(', ')}` : ''}`)
    })
    console.log(`  explanation: ${check.explanation}`)
    if (check.quote) console.log(`  quote: ${check.quote}`)
    if (answer.note) console.log(`  reader's note: ${answer.note}`)
  }
  console.log(`\n${sheet.answers.length} asked: ${counts.agree} agree with the key (${counts.flagged} of them flagged, ${counts.noted} with a note), `
    + `${counts.disagree} disagree, ${counts.unanswered} unanswered, ${counts.changed} changed since the quiz`)
}
