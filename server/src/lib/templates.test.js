import { describe, it, expect } from 'vitest'
import { getTemplate } from './templates.js'

describe('getTemplate', () => {
  it.each(['website', 'app', 'design'])('%s has 12 well-formed decisions', (type) => {
    const template = getTemplate(type)
    expect(template.type).toBe(type)
    expect(template.decisions).toHaveLength(12)

    const ids = template.decisions.map((d) => d.id)
    expect(new Set(ids).size).toBe(12)

    const priorities = template.decisions.map((d) => d.priority).sort((a, b) => a - b)
    expect(priorities).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])

    for (const d of template.decisions) {
      expect(typeof d.label).toBe('string')
      expect(typeof d.question).toBe('string')
      expect(Array.isArray(d.options)).toBe(true)
      expect(d.options.length).toBeLessThanOrEqual(8)
    }
  })

  it('returns null for unknown types, odd input and path tricks', () => {
    expect(getTemplate('video')).toBeNull()
    expect(getTemplate('../package')).toBeNull()
    expect(getTemplate(undefined)).toBeNull()
    expect(getTemplate(42)).toBeNull()
  })
})