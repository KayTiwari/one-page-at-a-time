import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = new URL('..', import.meta.url).pathname
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)])

// Everything we write: UI copy, comments, and styles. Book text lives in section.json and
// test fixtures quote it, so both are exempt. Code that must match a book em-dash uses —.
const ours = walk(join(root, 'src')).filter((path) => /\.(tsx?|css)$/.test(path) && !/\.test\.ts$/.test(path))

describe('house copy rules', () => {
  it.each(ours.map((path) => [relative(root, path), path]))('%s has no em-dashes or "actually"', (_, path) => {
    const hits = readFileSync(path, 'utf8').split('\n')
      .flatMap((line, i) => /—|\bactually\b/i.test(line) ? [`${i + 1}: ${line.trim()}`] : [])
    expect(hits).toEqual([])
  })
})
