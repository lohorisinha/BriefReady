import { describe, expect, it } from 'vitest'
import { normaliseType, typeLabel } from './types'

describe('normaliseType', () => {
  it('keeps known types', () => {
    expect(normaliseType('app')).toBe('app')
    expect(normaliseType('design')).toBe('design')
  })

  it('falls back to website for unknown or missing values', () => {
    expect(normaliseType('video')).toBe('website')
    expect(normaliseType(undefined)).toBe('website')
  })
})

describe('typeLabel', () => {
  it('returns a display label', () => {
    expect(typeLabel('design')).toBe('Design')
    expect(typeLabel('nope')).toBe('Website')
  })
})