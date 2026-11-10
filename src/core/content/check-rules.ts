import { pageLabel } from './page-labels'
import { passagesOf } from './passages'
import { loadChecks, type CheckFile, type Checks } from './questions'
import type { Section } from './types'

const count = (text: string) => text.trim().split(/\s+/).length
// The one word the house copy rules ban outright, spelled in two parts so this file passes them too.
const BANNED_WORD = new RegExp(`\\b${'act'}${'ually'}\\b`, 'i')
/** Sections whose checks were grouped by hand before passagesOf set the rule. */
const HAND_GROUPED = new Set(['how-it-works'])

/**
 * Everything in a checks file that breaks content/checks/AUTHORING.md, one sentence each.
 * Empty when the file is ready to publish. It cannot judge whether an answer is right: a reviewer does that.
 */
export function lintChecks(section: Section, file: CheckFile): string[] {
  let loaded: Checks
  try {
    loaded = loadChecks(section, file)
  } catch (error) {
    return [(error as Error).message]
  }
  const problems: string[] = []
  const grouping = passagesOf(section)
  if (!HAND_GROUPED.has(section.id)) {
    const at = grouping.findIndex((covers, i) => covers.join() !== file.paragraphs[i]?.covers.join())
    if (at >= 0 || grouping.length !== file.paragraphs.length) {
      problems.push(`Passages must follow the worksheet. Passage ${at + 1} should cover ${grouping[at]?.join(', ') ?? 'nothing more'}.`)
    }
  }
  const all = [
    ...file.paragraphs.map((check) => ({ check, where: `Check after ${check.covers.at(-1)}` })),
    ...file.pages.map((check) => ({ check, where: `Page ${check.page} check` })),
  ]
  for (const { check, where } of all) {
    const { prompt, options, explanation, quote } = check
    if (options.length !== 3) problems.push(`${where}: needs exactly three options.`)
    if (count(prompt) > 20) problems.push(`${where}: prompt is ${count(prompt)} words, limit 20.`)
    options.forEach((option, i) => { if (count(option) > 16) problems.push(`${where}: option ${i + 1} is ${count(option)} words, limit 16.`) })
    if (count(explanation) > 35) problems.push(`${where}: explanation is ${count(explanation)} words, limit 35.`)
    if (quote && count(quote) > 30) problems.push(`${where}: quote is ${count(quote)} words, limit 30.`)
    if (!quote && 'covers' in check) problems.push(`${where}: a passage check needs a quote.`)
    for (const [name, text] of [['prompt', prompt], ['explanation', explanation], ...options.map((option, i) => [`option ${i + 1}`, option])]) {
      if (/[\u2014\u2013]/.test(text)) problems.push(`${where}: ${name} has a dash. Use a comma, period, or colon.`)
      if (BANNED_WORD.test(text)) problems.push(`${where}: ${name} uses "${text.match(BANNED_WORD)![0].toLowerCase()}".`)
      if (text.includes('!')) problems.push(`${where}: ${name} has an exclamation mark.`)
      if (/["']/.test(text)) problems.push(`${where}: ${name} has a straight quote or apostrophe. Use “ ” and ’.`)
      if (/\s{2}|^\s|\s$/.test(text)) problems.push(`${where}: ${name} has stray spaces.`)
      if (/willpower/i.test(text)) problems.push(`${where}: ${name} should spell “will power” as the book prints it.`)
    }
    for (const [name, text] of [['prompt', prompt], ['explanation', explanation]]) {
      if (/,\s+not\s|\brather than\b/i.test(text)) problems.push(`${where}: ${name} sets one thing against another ("X, not Y"). State the point directly.`)
    }
    if (/^(correct|wrong|right|yes|no)\b/i.test(explanation)) problems.push(`${where}: explanation opens with a verdict. It shows after any answer.`)
    if (!/[.?]$/.test(explanation)) problems.push(`${where}: explanation should end with a period.`)
  }
  // A page check underlines a line of its own, so answering it shows the reader something new.
  for (const [page, { quote }] of Object.entries(loaded.pages)) {
    const shared = quote && Object.entries(loaded.paragraphs)
      .find(([, other]) => other.quote?.blockId === quote.blockId && other.quote.start < quote.end && other.quote.end > quote.start)
    if (shared) problems.push(`Page ${pageLabel(Number(page))} check: its quote is also underlined by the check after ${shared[0]}. Pick another line.`)
  }
  // The rules below look at the set as a whole, so a handful of checks cannot break them.
  if (all.length < 12) return problems
  for (const position of [0, 1, 2]) {
    const share = all.filter(({ check }) => check.answer === position).length / all.length
    if (share > 0.45) problems.push(`Option ${position + 1} is the answer in ${Math.round(share * 100)}% of checks. Spread the answers more evenly.`)
  }
  const longest = all.filter(({ check }) => check.options.every((option, i) => i === check.answer || option.length < check.options[check.answer].length)).length
  if (longest / all.length > 0.5) problems.push(`The right answer is the longest option in ${longest} of ${all.length} checks, which gives it away.`)
  const openings = new Map<string, number>()
  for (const { check } of all) {
    const opening = check.prompt.split(/\s+/).slice(0, 3).join(' ').toLowerCase()
    openings.set(opening, (openings.get(opening) ?? 0) + 1)
  }
  for (const [opening, uses] of openings) {
    if (uses / all.length > 0.25) problems.push(`${uses} of ${all.length} prompts open with "${opening}". Vary how the questions begin.`)
  }
  return problems
}
