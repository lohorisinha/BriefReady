import { describe, it, expect } from 'vitest'
import { parseReply } from './reply.js'

const template = {
  decisions: [
    {
      id: 'pages',
      label: 'Pages',
      priority: 1,
      question: 'How many pages, and which ones?',
      options: ['Up to 5 pages', '6 to 10 pages'],
    },
    {
      id: 'deadline',
      label: 'Deadline',
      priority: 2,
      question: 'By when do you need it?',
      options: ['Within a month', 'Later than that'],
    },
    {
      id: 'launch',
      label: 'Launch date',
      priority: 3,
      question: 'When should it launch, and who signs off?',
      options: [],
    },
  ],
}
const open = ['pages', 'deadline', 'launch']

describe('parseReply', () => {
  it('maps letters and free text to the open questions', () => {
    const { changes, skipped } = parseReply('1b, 2a, 3 Friday', open, template)
    expect(skipped).toEqual([])
    expect(changes.map((c) => c.id)).toEqual(['pages', 'deadline', 'launch'])
    expect(changes[0].value).toBe('6 to 10 pages')
    expect(changes[1].value).toBe('Within a month')
    expect(changes[2].value).toBe('Friday')
    expect(changes.every((c) => c.status === 'confirmed' && c.source === 'reply')).toBe(true)
  })

  it('quotes are exact slices of the reply', () => {
    const reply = '1a\n2b;  3 next Friday'
    const { changes } = parseReply(reply, open, template)
    for (const c of changes) expect(reply.slice(c.start, c.end)).toBe(c.quote)
    expect(changes[2].quote).toBe('3 next Friday')
  })

  it('adds a note after a letter', () => {
    const { changes } = parseReply('1b: maybe 8', open, template)
    expect(changes[0].value).toBe('6 to 10 pages: maybe 8')
  })

  it('keeps commas inside a free-text answer', () => {
    const { changes } = parseReply('3 Friday, evening', open, template)
    expect(changes[0].value).toBe('Friday, evening')
  })

  it('skips unknown questions, options, duplicates and unnumbered text', () => {
    const { changes, skipped } = parseReply('9a, 1z, 2a, 2b\nhello', open, template)
    expect(changes.map((c) => c.id)).toEqual(['deadline'])
    expect(skipped.map((s) => s.reason)).toEqual([
      'unknown_question',
      'unknown_option',
      'duplicate',
      'no_number',
    ])
  })

  it('takes the single option line under a pasted-back question', () => {
    const reply = '1. How many pages, and which ones?\n   a) Up to 5 pages\n\n2. By when do you need it?\n   a) Within a month'
    const { changes, skipped } = parseReply(reply, open, template)
    expect(skipped).toEqual([])
    expect(changes.map((c) => c.value)).toEqual(['Up to 5 pages', 'Within a month'])
    expect(changes[0].quote).toBe('a) Up to 5 pages')
    for (const c of changes) expect(reply.slice(c.start, c.end)).toBe(c.quote)
  })

  it('never confirms a line from the question text alone', () => {
    const { changes, skipped } = parseReply('1. How many pages, and which ones?\n3. When should it launch, and who signs off?', open, template)
    expect(changes).toEqual([])
    expect(skipped.map((s) => s.reason)).toEqual(['question_only', 'question_only'])
  })

  it('skips a pasted-back question with every option still listed', () => {
    const reply = '1. How many pages, and which ones?\n   a) Up to 5 pages\n   b) 6 to 10 pages'
    const { changes, skipped } = parseReply(reply, open, template)
    expect(changes).toEqual([])
    expect(skipped.map((s) => s.reason)).toEqual(['ambiguous'])
  })
})