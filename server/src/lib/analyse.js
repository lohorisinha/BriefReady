import { findQuote } from './quoteCheck.js'
import { ExtractionSchema } from './schemas.js'
import { findVagueWords } from './vagueWords.js'

const MAX_ATTEMPTS = 2

async function extractWithRetry(extract, text, template) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const raw = await extract(text, template)
      const parsed = ExtractionSchema.safeParse(raw)
      if (parsed.success) return parsed.data.items
      console.error(`Extraction attempt ${attempt}: response did not match the expected shape`)
    } catch (err) {
      console.error(`Extraction attempt ${attempt} failed: ${err.message}`)
    }
  }
  return null
}

function overlapping(vague, start, end) {
  return vague.filter((v) => v.start < end && v.end > start)
}

function missingLine(decision, note) {
  return {
    type: 'line',
    id: decision.id,
    label: decision.label,
    priority: decision.priority,
    status: 'missing',
    value: 'To be confirmed',
    quote: null,
    start: null,
    end: null,
    method: null,
    note,
  }
}

export async function* analyse(text, template, extract) {
  yield {
    type: 'start',
    total: template.decisions.length,
    decisions: template.decisions.map((d) => ({ id: d.id, label: d.label })),
  }

  const items = await extractWithRetry(extract, text, template)
  const mode = items ? 'live' : 'rules-only'

  if (!items) {
    yield {
      type: 'notice',
      message:
        'The AI model was unavailable, so this is a limited review. Only vague words and missing decisions are shown.',
    }
  }

  const vague = findVagueWords(text)
  const known = new Set(template.decisions.map((d) => d.id))
  const byDecision = new Map()
  let ignored = 0

  for (const item of items ?? []) {
    if (!known.has(item.decision_id) || byDecision.has(item.decision_id)) {
      ignored += 1
      continue
    }
    byDecision.set(item.decision_id, item)
  }

  const ordered = [...template.decisions].sort((a, b) => a.priority - b.priority)
  let settled = 0
  let dropped = 0

  for (const decision of ordered) {
    const item = byDecision.get(decision.id)

    if (!item) {
      yield missingLine(decision, null)
      continue
    }

    const found = findQuote(text, item.quote)

    if (!found.found) {
      dropped += 1
      yield missingLine(decision, 'An unverified model suggestion was dropped.')
      continue
    }

    const hits = overlapping(vague, found.start, found.end)
    let status = item.status
    let note = null

    if (status === 'confirmed' && hits.length > 0) {
      status = 'unclear'
      note = `Contains a vague word: "${hits[0].word}".`
    }

    if (status === 'confirmed') settled += 1

    yield {
      type: 'line',
      id: decision.id,
      label: decision.label,
      priority: decision.priority,
      status,
      value: item.value,
      quote: text.slice(found.start, found.end),
      start: found.start,
      end: found.end,
      method: found.method,
      note,
    }
  }

  yield { type: 'vague', flags: vague }

  yield {
    type: 'done',
    mode,
    settled,
    total: template.decisions.length,
    dropped,
    ignored,
  }
}