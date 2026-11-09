import type { Block, Section } from './types.ts'

/** A passage shorter than this joins the one after it, so a check never follows a single short line. */
export const MIN_PASSAGE_WORDS = 40

const words = (blocks: Block[]) => blocks.reduce((sum, block) => sum + block.text.trim().split(/\s+/).length, 0)

/**
 * Groups a section's blocks into passages, in order. Each passage gets one check, shown after its last block.
 * A list, table, or verse joins the sentence that introduces it, and list items stay together, though a list
 * that runs onto a new page starts a new passage there. Short passages then join the passage that follows.
 */
export function passagesOf(section: Section): string[][] {
  const groups: Block[][] = []
  for (const block of section.blocks) {
    const group = groups.at(-1)
    const last = group?.at(-1)
    const joins = last && block.kind !== 'paragraph' && (last.text.trimEnd().endsWith(':') || last.kind === block.kind) &&
      !(block.kind === 'step' && block.page !== last.page)
    if (joins) group!.push(block)
    else groups.push([block])
  }
  const passages: Block[][] = []
  let carried: Block[] = []
  for (const group of groups) {
    carried = [...carried, ...group]
    if (words(carried) >= MIN_PASSAGE_WORDS) {
      passages.push(carried)
      carried = []
    }
  }
  // Short lines at the very end of a chapter have nothing after them, so they close the last passage.
  if (carried.length) {
    if (passages.length) passages.at(-1)!.push(...carried)
    else passages.push(carried)
  }
  return passages.map((passage) => passage.map((block) => block.id))
}
