import { describe, expect, it } from 'vitest'
import { describeMask, maskText, parseNames } from './mask'

describe('maskText', () => {
  it('masks emails', () => {
    const result = maskText('mail me at Rahul.S@example.co.in please')
    expect(result.text).toBe('mail me at [EMAIL_1] please')
    expect(result.counts.email).toBe(1)
  })

  it('gives the same token to the same phone number in different formats', () => {
    const result = maskText('call +91 98765 43210 or 9876543210')
    expect(result.text).toBe('call [PHONE_1] or [PHONE_1]')
    expect(result.counts.phone).toBe(1)
  })

  it('masks two phone numbers separated by a space', () => {
    expect(maskText('9876543210 9123456789').text).toBe('[PHONE_1] [PHONE_2]')
  })

  it('masks international numbers as phones', () => {
    expect(maskText('call +44 20 7946 0958 now').text).toBe('call [PHONE_1] now')
  })

  it('masks long digit runs as numbers', () => {
    const result = maskText('Aadhaar 1234 5678 9012 card 4111 1111 1111 1111')
    expect(result.text).toBe('Aadhaar [NUMBER_1] card [NUMBER_2]')
  })

  it('leaves money, dates and page counts alone', () => {
    const text = 'Budget is 60,000 INR, live by 2026-12-04, 4 pages, 1,00,000.'
    expect(maskText(text).text).toBe(text)
  })

  it('leaves the Hinglish example unchanged', () => {
    const text =
      'bhai ek simple site bana do, jaldi chahiye. 4 pages honge, content hum denge. Modern look chahiye, budget baad me batata hu.'
    expect(maskText(text).total).toBe(0)
    expect(maskText(text).text).toBe(text)
  })

  it('masks listed names, longest first, case-insensitively', () => {
    const names = parseNames('Rahul Sharma, rahul; ')
    expect(names).toEqual(['Rahul Sharma', 'rahul'])
    expect(maskText('Rahul Sharma will pay. Ask rahul', names).text).toBe('[NAME_1] will pay. Ask [NAME_2]')
  })

  it('does not mask a name inside a longer word', () => {
    expect(maskText('Ramesh and Ram', ['Ram']).text).toBe('Ramesh and [NAME_1]')
  })

  it('never rewrites existing placeholders when a name matches them', () => {
    expect(maskText('write to a@b.com', ['email']).text).toBe('write to [EMAIL_1]')
  })
})

describe('describeMask', () => {
  it('summarises counts with plurals', () => {
    expect(describeMask({ email: 1, phone: 2, number: 0, name: 1 })).toBe('1 email, 2 phone numbers, 1 name')
  })

  it('returns null when nothing was masked', () => {
    expect(describeMask({ email: 0, phone: 0, number: 0, name: 0 })).toBeNull()
  })
})