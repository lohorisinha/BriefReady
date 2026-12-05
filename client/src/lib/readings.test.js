import { describe, expect, it } from 'vitest'
import { EFFORT_LABELS, collectReadings, readingsFor } from './readings'

const KNOWN = [
  'modern',
  'simple',
  'quickly',
  'quick',
  'asap',
  'urgent',
  'soon',
  'jaldi chahiye',
  'jaldi',
  'turant',
  'fatafat',
  'taratari',
  'fast',
  'clean',
  'minimal',
  'nice',
  'good',
  'attractive',
  'badhiya',
  'accha',
  'sundor',
  'professional',
  'user-friendly',
  'premium',
]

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

  it('gives every reading text and a known effort level', () => {
    for (const word of KNOWN) {
      const readings = readingsFor(word)
      expect(readings.length).toBeGreaterThanOrEqual(2)
      for (const reading of readings) {
        expect(typeof reading.text).toBe('string')
        expect(reading.text.length).toBeGreaterThan(0)
        expect(Object.keys(EFFORT_LABELS)).toContain(reading.effort)
      }
    }
  })

  it('shows a real spread of effort for the word modern', () => {
    const levels = new Set(readingsFor('modern').map((reading) => reading.effort))
    expect(levels.size).toBeGreaterThan(1)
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