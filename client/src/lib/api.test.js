import { describe, expect, it } from 'vitest'
import { joinUrl } from './api'

describe('joinUrl', () => {
  it('keeps a relative path when no base is set', () => {
    expect(joinUrl(undefined, '/api/health')).toBe('/api/health')
    expect(joinUrl('', '/api/health')).toBe('/api/health')
  })

  it('prefixes the base and drops trailing slashes', () => {
    expect(joinUrl('https://api.example.com', '/api/health')).toBe('https://api.example.com/api/health')
    expect(joinUrl('https://api.example.com//', '/api/health')).toBe('https://api.example.com/api/health')
  })

  it('ignores whitespace around the base', () => {
    expect(joinUrl('  https://api.example.com/ ', '/api/x')).toBe('https://api.example.com/api/x')
  })
})