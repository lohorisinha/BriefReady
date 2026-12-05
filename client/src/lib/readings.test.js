import { describe, expect, it } from 'vitest'
import { collectReadings, readingsFor } from './readings'

describe('readingsFor', () => {
  it('finds readings case-insensitively', () => {
    expect(readingsFor('Modern').length).toBeGreaterThan(1)
  })

  it('knows Hinglish phrases', () => {
    expect(readingsFor('jaldi chahiye')).not.toBeNull()
  })

  it('returns null for unknown words and bad input', () => {
    expect(readingsFor('purple')).toBeNull()
    expect(readingsFor(undefined)).toBeNull()
  })
})

describe('collectReadings', () => {
  it('lists each word once and skips unknown ones', () => {
    const vague = [
      { word: 'Modern', start: 0, end: 6 },
      { word: 'modern', start: 20, end: 26 },
      { word: 'purple', start: 30, end: 36 },
      { word: 'jaldi', start: 40, end: 45 },
    ]
    expect(collectReadings(vague).map((item) => item.word)).toEqual(['Modern', 'jaldi'])
  })

  it('returns an empty list when nothing is vague', () => {
    expect(collectReadings([])).toEqual([])
    expect(collectReadings(undefined)).toEqual([])
  })
})