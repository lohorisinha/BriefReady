import { describe, it, expect } from 'vitest'
import { findVagueWords } from './vagueWords.js'

describe('findVagueWords', () => {
  it('finds vague words case-insensitively with original offsets', () => {
    const text = 'Need a Modern site ASAP'
    const found = findVagueWords(text)
    expect(found.map((f) => f.word)).toEqual(['Modern', 'ASAP'])
    expect(text.slice(found[0].start, found[0].end)).toBe('Modern')
  })

  it('finds Hinglish words and prefers the longer phrase', () => {
    const found = findVagueWords('bhai ek simple site bana do, jaldi chahiye')
    expect(found.map((f) => f.word)).toEqual(['simple', 'jaldi chahiye'])
  })

  it('does not match inside longer words', () => {
    expect(findVagueWords('simplest approach, fasting, soonish')).toEqual([])
  })

  it('returns an empty list for non-string input', () => {
    expect(findVagueWords(undefined)).toEqual([])
  })
})