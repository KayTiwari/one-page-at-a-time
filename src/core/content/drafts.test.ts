import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lintChecks } from './check-rules'
import { book } from './pages'
import type { CheckFile } from './questions'

// Checks being written live in content/checks/drafts/ until they pass. Run `npm run checks:drafts`.
const folder = new URL('../../../content/checks/drafts/', import.meta.url)
const drafts = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.json')).sort() : []

describe('draft checks', () => {
  it.each(drafts)('%s follows the authoring rules', (name) => {
    const file = JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as CheckFile
    const section = book.find((s) => s.id === file.section)
    expect(section, `"${file.section}" is not a section id`).toBeTruthy()
    expect(lintChecks(section!, file)).toEqual([])
  })

  it('reads the drafts folder', () => {
    expect(Array.isArray(drafts)).toBe(true)
  })
})
