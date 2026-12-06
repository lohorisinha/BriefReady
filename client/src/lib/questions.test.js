import { describe, expect, it } from 'vitest'
import { buildQuestions, numberFor, questionNumbers } from './questions'

const decisions = [
  { id: 'budget', priority: 2, question: 'Budget?' },
  { id: 'goal', priority: 1, question: 'Goal?' },
  { id: 'deadline', priority: 3, question: 'Deadline?' },
]

function row(id, status, userValue = '') {
  return { id, label: id, status, userValue }
}

describe('buildQuestions', () => {
  it('skips confirmed and checking rows and orders by priority', () => {
    const rows = [row('budget', 'missing'), row('goal', 'unclear'), row('deadline', 'confirmed')]
    expect(buildQuestions(rows, decisions).map((item) => item.row.id)).toEqual(['goal', 'budget'])
  })

  it('keeps a confirmed row the user overrode', () => {
    const rows = [row('deadline', 'confirmed', 'Friday')]
    expect(buildQuestions(rows, decisions).map((item) => item.row.id)).toEqual(['deadline'])
  })

  it('ignores rows with no matching decision', () => {
    expect(buildQuestions([row('other', 'missing')], decisions)).toEqual([])
  })
})

describe('numberFor', () => {
  it('uses the position in asked when the question was asked', () => {
    expect(numberFor('b', 0, ['a', 'b'])).toBe(2)
  })

  it('counts on from asked when it was not asked yet', () => {
    expect(numberFor('c', 0, [])).toBe(1)
    expect(numberFor('c', 1, ['a'])).toBe(3)
  })
})

describe('questionNumbers', () => {
  it('numbers open rows the same way the questions list does', () => {
    const rows = [row('budget', 'missing'), row('goal', 'unclear'), row('deadline', 'confirmed')]
    const numbers = questionNumbers(rows, decisions, [])
    expect(numbers.get('goal')).toBe(1)
    expect(numbers.get('budget')).toBe(2)
    expect(numbers.has('deadline')).toBe(false)
  })

  it('keeps asked numbers stable after another line is settled', () => {
    const rows = [row('budget', 'missing'), row('goal', 'confirmed')]
    const numbers = questionNumbers(rows, decisions, ['goal', 'budget'])
    expect(numbers.get('budget')).toBe(2)
  })
})