import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { book } from '../content/pages'
import { wordsOf, type SectionTimings } from './recorded'
import manifest from './recordings.json'

const root = new URL('../../../public/narration/', import.meta.url)
const digest = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 12)
const recorded = Object.entries(manifest.voices as Record<string, { name: string; sections: Record<string, { passages: number; of: number; seconds: number }> }>)
  .flatMap(([voice, { sections }]) => Object.entries(sections).map(([sectionId, counts]) => ({ voice, sectionId, counts })))

// Every recording is held to the text it was made from. A passage whose words change must be recorded again:
// see scripts/narration/generate.py.
describe('recorded narration files', () => {
  it('has at least one recorded section', () => {
    expect(recorded.length).toBeGreaterThan(0)
  })

  describe.each(recorded)('$voice reading $sectionId', ({ voice, sectionId, counts }) => {
    const section = book.find((each) => each.id === sectionId)
    const timings = JSON.parse(readFileSync(new URL(`${voice}/${sectionId}.json`, root), 'utf8')) as SectionTimings

    it('covers the whole section, with a sample of the voice', () => {
      expect(section, `section ${sectionId}`).toBeDefined()
      expect(counts.passages).toBe(counts.of)
      expect(Object.keys(timings.blocks).sort()).toEqual(section!.blocks.map((block) => block.id).sort())
      expect(existsSync(new URL(`${voice}/sample.m4a`, root))).toBe(true)
    })

    it('was made from the words the section has now, and has a sound file for every passage', () => {
      for (const block of section!.blocks) {
        expect(timings.blocks[block.id].hash, `${block.id} was recorded from other words`).toBe(digest(block.text))
        expect(existsSync(new URL(`${voice}/${block.id}.m4a`, root)), `${block.id}.m4a`).toBe(true)
      }
    })

    it('times every word, in order, inside the recording', () => {
      for (const block of section!.blocks) {
        const entry = timings.blocks[block.id]
        const words = wordsOf(entry)
        expect(words.length, block.id).toBe(block.text.match(/[^\s—]+/g)!.length)
        let offset = 0, ms = 0
        for (const word of words) {
          expect(word.start, `${block.id} at ${word.start}`).toBeGreaterThanOrEqual(offset)
          expect(word.end).toBeGreaterThan(word.start)
          expect(word.end).toBeLessThanOrEqual(block.text.length)
          expect(word.t0, `${block.id} at ${word.start}`).toBeGreaterThanOrEqual(ms)
          expect(word.t1).toBeGreaterThanOrEqual(word.t0)
          offset = word.end
          ms = word.t0
        }
        expect(entry.ms, block.id).toBeGreaterThanOrEqual(words.at(-1)!.t1)
      }
    })
  })
})
