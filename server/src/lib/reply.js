import { findVagueWords } from './vagueWords.js'

const LETTERS = 'abcdefgh'
const NUMBERED = /^(\d{1,2})\s*[.):\-]?\s*(.*)$/s
const SHORT_CHOICE = /^([a-z])(?:\s*[:\-]\s*(.+))?$/i
const LETTER_LINE = /^\(?([a-h])\s*[).:]\s*(.+)$/i

export function optionText(option) {
  if (typeof option === 'string') return option
  return option?.text ?? option?.label ?? option?.value ?? null
}

export function squash(value) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

export function isEcho(rest, question) {
  if (typeof question !== 'string') return false
  const r = squash(rest)
  const q = squash(question)
  if (!r || !q) return false
  return r === q || r.startsWith(q) || (q.startsWith(r) && r.length >= q.length * 0.6)
}

function splitReply(reply) {
  const pieces = []
  let lineStart = 0

  for (const line of reply.split('\n')) {
    const starts = [0]
    const ends = []

    for (const m of line.matchAll(/[,;](?=\s*\d{1,2}(?![\d,]))/g)) {
      ends.push(m.index)
      starts.push(m.index + 1)
    }
    ends.push(line.length)

    for (let i = 0; i < starts.length; i++) {
      const raw = line.slice(starts[i], ends[i])
      const lead = raw.length - raw.trimStart().length
      const text = raw.trim()
      if (!text) continue
      const start = lineStart + starts[i] + lead
      pieces.push({ text, start, end: start + text.length })
    }

    lineStart += line.length + 1
  }

  return pieces
}

function build(decision, value, piece) {
  const hits = findVagueWords(piece.text)
  const vague = hits.length > 0

  return {
    id: decision.id,
    label: decision.label,
    priority: decision.priority,
    status: vague ? 'unclear' : 'confirmed',
    value,
    quote: piece.text,
    start: piece.start,
    end: piece.end,
    source: 'reply',
    note: vague ? `Contains a vague word: "${hits[0].word}".` : null,
  }
}

export function parseReply(reply, openIds, template) {
  const byId = new Map(template.decisions.map((d) => [d.id, d]))
  const entries = []
  const skipped = []
  const skip = (piece, reason) => skipped.push({ fragment: piece.text, reason, at: piece.start })
  let last = null

  for (const piece of splitReply(reply)) {
    const m = NUMBERED.exec(piece.text)

    if (m) {
      const number = Number(m[1])
      const decision = number >= 1 && number <= openIds.length ? byId.get(openIds[number - 1]) : null
      const rest = m[2].trim()
      last = {
        piece,
        decision,
        rest,
        echo: decision ? isEcho(rest, decision.question) : false,
        letters: [],
      }
      entries.push(last)
      continue
    }

    const letter = LETTER_LINE.exec(piece.text)
    if (letter && last && last.echo) {
      last.letters.push({ piece, index: LETTERS.indexOf(letter[1].toLowerCase()) })
      continue
    }

    skip(piece, 'no_number')
  }

  const used = new Set()
  const changes = []

  for (const entry of entries) {
    if (!entry.decision) {
      skip(entry.piece, 'unknown_question')
      continue
    }

    if (used.has(entry.decision.id)) {
      skip(entry.piece, 'duplicate')
      continue
    }

    const options = entry.decision.options ?? []

    if (entry.echo) {
      if (entry.letters.length === 0) {
        skip(entry.piece, 'question_only')
        continue
      }
      if (entry.letters.length > 1) {
        skip(entry.piece, 'ambiguous')
        continue
      }

      const pick = entry.letters[0]
      const chosen = optionText(options[pick.index])
      if (!chosen) {
        skip(pick.piece, 'unknown_option')
        continue
      }

      used.add(entry.decision.id)
      changes.push(build(entry.decision, chosen, pick.piece))
      continue
    }

    if (!entry.rest) {
      skip(entry.piece, 'empty')
      continue
    }

    let value = entry.rest
    const short = SHORT_CHOICE.exec(entry.rest)

    if (short) {
      const chosen = optionText(options[LETTERS.indexOf(short[1].toLowerCase())])
      if (!chosen) {
        skip(entry.piece, 'unknown_option')
        continue
      }
      value = short[2] ? `${chosen}: ${short[2].trim()}` : chosen
    }

    used.add(entry.decision.id)
    changes.push(build(entry.decision, value, entry.piece))
  }

  skipped.sort((a, b) => a.at - b.at)

  return {
    changes,
    skipped: skipped.map(({ fragment, reason }) => ({ fragment, reason })),
  }
}