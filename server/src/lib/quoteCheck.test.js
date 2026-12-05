import { describe, it, expect } from 'vitest'
import { findQuote } from './quoteCheck.js'

const request = 'Landing page chahiye, 4 pages, content hum denge. Modern look, jaldi.'

describe('findQuote', () => {
  it('finds an exact quote and returns original offsets', () => {
    const r = findQuote(request, 'content hum denge')
    expect(r.found).toBe(true)
    expect(r.method).toBe('exact')
    expect(request.slice(r.start, r.end)).toBe('content hum denge')
  })

  it('ignores case', () => {
    expect(findQuote(request, 'LANDING PAGE').found).toBe(true)
  })

  it('ignores extra whitespace and line breaks in the original', () => {
    const messy = 'we will send   content   hum\n denge soon'
    const r = findQuote(messy, 'content hum denge')
    expect(r.found).toBe(true)
    expect(messy.slice(r.start, r.end)).toBe('content   hum\n denge')
  })

  it('treats curly and straight quotes as the same', () => {
    expect(findQuote('Don\u2019t use stock photos', "Don't use stock photos").found).toBe(true)
  })

  it('keeps Hinglish quotes in the original text', () => {
    const text = 'bhai ek simple site bana do, jaldi chahiye'
    const r = findQuote(text, 'jaldi chahiye')
    expect(r.found).toBe(true)
    expect(text.slice(r.start, r.end)).toBe('jaldi chahiye')
  })

  it('works with Devanagari script', () => {
    const text = 'भाई एक सिंपल साइट बना दो'
    expect(findQuote(text, 'सिंपल साइट').found).toBe(true)
  })

  it('accepts a small typo in a long quote as a near match', () => {
    const r = findQuote(request, 'landing page chahiye, 4 pagse')
    expect(r.found).toBe(true)
    expect(r.method).toBe('near')
  })

  it('does not forgive typos in short quotes', () => {
    expect(findQuote(request, '4 pagez').found).toBe(false)
  })

  it('rejects a quote the client never wrote', () => {
    expect(findQuote(request, 'budget is 50000 rupees').found).toBe(false)
  })

  it('rejects empty and very short quotes', () => {
    expect(findQuote(request, '').found).toBe(false)
    expect(findQuote(request, 'a').found).toBe(false)
  })

  it('rejects non-string input', () => {
    expect(findQuote(null, 'x y z').found).toBe(false)
    expect(findQuote(request, undefined).found).toBe(false)
  })
})