import { describe, expect, it } from 'vitest'
import { buildChecklist, formatBrief } from './checklist'

const DECISIONS = [
  { id: 'pages', priority: 2 },
  { id: 'purpose_audience', priority: 1 },
  { id: 'deadline', priority: 5 },
  { id: 'budget', priority: 4 },
]

function row(overrides) {
  return {
    id: 'pages',
    label: 'Pages',
    status: 'missing',
    value: 'To be confirmed',
    quote: null,
    note: null,
    userValue: '',
    ...overrides,
  }
}

describe('buildChecklist', () => {
  it('puts confirmed lines with a quote under agreed', () => {
    const result = buildChecklist([row({ status: 'confirmed', value: '4 pages', quote: '4 pages' })], DECISIONS)
    expect(result.open).toEqual([])
    expect(result.agreed).toEqual([
      { id: 'pages', label: 'Pages', value: '4 pages', quote: '4 pages', source: 'original request', aiRead: false },
    ])
  })

  it('puts unclear and missing lines under open', () => {
    const result = buildChecklist(
      [
        row({ id: 'deadline', label: 'Deadline', status: 'unclear', quote: 'quickly', note: 'Contains a vague word: "quickly".' }),
        row({ id: 'budget', label: 'Budget' }),
      ],
      DECISIONS
    )
    expect(result.agreed).toEqual([])
    expect(result.open.map((item) => item.id)).toEqual(['budget', 'deadline'])
    expect(result.open[1].status).toBe('unclear')
    expect(result.open[1].quote).toBe('quickly')
    expect(result.open[1].note).toContain('quickly')
  })

  it('never treats a line added by the user as agreed', () => {
    const result = buildChecklist(
      [row({ status: 'confirmed', value: '4 pages', quote: '4 pages', userValue: '6 pages' })],
      DECISIONS
    )
    expect(result.agreed).toEqual([])
    expect(result.open).toHaveLength(1)
    expect(result.open[0].status).toBe('user')
    expect(result.open[0].userValue).toBe('6 pages')
    expect(result.open[0].quote).toBeNull()
  })

  it('skips lines that are still being checked', () => {
    const result = buildChecklist([row({ status: 'checking' })], DECISIONS)
    expect(result.agreed).toEqual([])
    expect(result.open).toEqual([])
  })

  it('orders items by decision priority', () => {
    const result = buildChecklist(
      [
        row({ id: 'deadline', label: 'Deadline', status: 'confirmed', value: 'Friday', quote: 'Friday' }),
        row({ id: 'purpose_audience', label: 'Purpose', status: 'confirmed', value: 'Bakery', quote: 'bakery' }),
        row({ id: 'pages', label: 'Pages', status: 'confirmed', value: '4', quote: '4 pages' }),
      ],
      DECISIONS
    )
    expect(result.agreed.map((item) => item.id)).toEqual(['purpose_audience', 'pages', 'deadline'])
  })

  it('keeps row order when decisions are not available', () => {
    const result = buildChecklist([row({ id: 'b', label: 'B' }), row({ id: 'a', label: 'A' })], [])
    expect(result.open.map((item) => item.id)).toEqual(['b', 'a'])
  })

  it('uses the client reply as the source when a reply confirmed the line', () => {
    const result = buildChecklist(
      [row({ status: 'confirmed', value: '3 to 5 pages', replyQuote: '2b', via: 'rules' })],
      DECISIONS
    )
    expect(result.agreed[0]).toMatchObject({ value: '3 to 5 pages', quote: '2b', source: 'client reply', aiRead: false })
  })

  it('shows the client quote instead of the AI summary for AI read replies', () => {
    const result = buildChecklist(
      [row({ status: 'confirmed', value: 'Four pages', replyQuote: 'four pages please', via: 'ai' })],
      DECISIONS
    )
    expect(result.agreed[0]).toMatchObject({
      value: 'four pages please',
      quote: null,
      source: 'client reply',
      aiRead: true,
    })
  })

  it('handles empty or missing input', () => {
    expect(buildChecklist([], DECISIONS)).toEqual({ agreed: [], open: [] })
    expect(buildChecklist(undefined, undefined)).toEqual({ agreed: [], open: [] })
  })
})

describe('formatBrief', () => {
  it('writes agreed and open sections with the client quote', () => {
    const list = buildChecklist(
      [
        row({ status: 'confirmed', value: '4 pages', quote: '4 pages' }),
        row({ id: 'deadline', label: 'Deadline', status: 'unclear', quote: 'quickly', note: 'Contains a vague word: "quickly".' }),
        row({ id: 'budget', label: 'Budget' }),
      ],
      DECISIONS
    )
    expect(formatBrief(list, 'Website')).toBe(
      [
        'PROJECT BRIEF (Website)',
        '',
        'AGREED WITH THE CLIENT',
        '- Pages: 4 pages. Client said: "4 pages" (original request)',
        '',
        'TO BE CONFIRMED',
        '- Budget: To be confirmed',
        '- Deadline: To be confirmed. Client said "quickly", which is unclear',
      ].join('\n')
    )
  })

  it('keeps lines added by the user out of the agreed section', () => {
    const list = buildChecklist(
      [row({ status: 'confirmed', value: '4 pages', quote: '4 pages', userValue: '6 pages' })],
      DECISIONS
    )
    const text = formatBrief(list, 'App')
    expect(text).toContain('PROJECT BRIEF (App)')
    expect(text).toContain('- Nothing is agreed yet')
    expect(text).toContain("- Pages: To be confirmed. Added by you, not the client's words: 6 pages")
  })

  it('shows the client words for AI read replies', () => {
    const list = buildChecklist(
      [row({ status: 'confirmed', value: 'Four pages', replyQuote: 'four pages please', via: 'ai' })],
      DECISIONS
    )
    expect(formatBrief(list, 'Website')).toContain(
      '- Pages: "four pages please" (client reply, read by AI, quote checked by code)'
    )
  })

  it('uses the note for unclear lines that came from a reply', () => {
    const list = buildChecklist(
      [row({ status: 'unclear', value: 'soon', note: 'Client reply: "soon".' })],
      DECISIONS
    )
    expect(formatBrief(list, 'Website')).toContain('- Pages: To be confirmed. Client reply: "soon".')
  })

  it('says so when nothing is left to confirm', () => {
    const list = buildChecklist([row({ status: 'confirmed', value: '4', quote: '4 pages' })], DECISIONS)
    expect(formatBrief(list, 'Website')).toContain('- Nothing left to confirm')
  })

  it('handles an empty checklist', () => {
    const text = formatBrief(undefined, 'Design')
    expect(text).toContain('- Nothing is agreed yet')
    expect(text).toContain('- Nothing left to confirm')
  })
})