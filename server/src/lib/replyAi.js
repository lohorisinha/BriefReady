import { findQuote } from './quoteCheck.js'
import { findVagueWords } from './vagueWords.js'
import { ExtractionSchema } from './schemas.js'
import { isEcho, optionText, squash } from './reply.js'

const MAX_ATTEMPTS = 2

async function extractWithRetry(extract, reply, decisions) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const raw = await extract(reply, decisions)
      const parsed = ExtractionSchema.safeParse(raw)
      if (parsed.success) return parsed.data.items
      console.error(`Reply attempt ${attempt}: response did not match the expected shape`)
    } catch (err) {
      console.error(`Reply attempt ${attempt} failed: ${err.message}`)
    }
  }
  return null
}

function picksOneOfSeveral(reply, quote, decision) {
  const options = (decision.options ?? []).map(optionText).filter(Boolean)
  const listed = options.filter((option) => findQuote(reply, option).found)
  if (listed.length < 2) return false
  const q = squash(quote)
  return listed.some((option) => q.endsWith(squash(option)))
}

function numbersIn(text) {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replaceAll(',', ''))
}

function checkedValue(value, quote, decision) {
  const options = (decision.options ?? []).map(optionText).filter(Boolean)
  const wanted = squash(value)
  if (options.some((option) => squash(option) === wanted)) return value

  const inQuote = new Set(numbersIn(quote))
  return numbersIn(value).every((n) => inQuote.has(n)) ? value : ''
}

export async function interpretReply(reply, openIds, template, extract) {
  const byId = new Map(template.decisions.map((d) => [d.id, d]))
  const decisions = openIds.map((id) => byId.get(id))
  const items = await extractWithRetry(extract, reply, decisions)

  if (!items) throw new Error('model_unavailable')

  const open = new Set(openIds)
  const used = new Set()
  const changes = []
  const skipped = []

  for (const item of items) {
    if (!open.has(item.decision_id)) {
      skipped.push({ fragment: item.quote, reason: 'unknown_question' })
      continue
    }

    if (used.has(item.decision_id)) {
      skipped.push({ fragment: item.quote, reason: 'duplicate' })
      continue
    }

    const decision = byId.get(item.decision_id)
    const found = findQuote(reply, item.quote)

    if (!found.found) {
      skipped.push({ fragment: item.quote, reason: 'unverified' })
      continue
    }

    const quote = reply.slice(found.start, found.end)

    if (isEcho(quote, decision.question)) {
      skipped.push({ fragment: quote, reason: 'question_only' })
      continue
    }

    if (picksOneOfSeveral(reply, quote, decision)) {
      skipped.push({ fragment: quote, reason: 'ambiguous' })
      continue
    }

    const hits = findVagueWords(quote)
    const vague = item.status === 'confirmed' && hits.length > 0

    used.add(item.decision_id)
    changes.push({
      id: decision.id,
      label: decision.label,
      priority: decision.priority,
      status: item.status === 'confirmed' && !vague ? 'confirmed' : 'unclear',
      value: checkedValue(item.value, quote, decision),
      quote,
      start: found.start,
      end: found.end,
      source: 'reply',
      via: 'ai',
      note: vague ? `Contains a vague word: "${hits[0].word}".` : null,
    })
  }

  return { changes, skipped }
}