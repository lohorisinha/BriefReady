import { distance } from 'fastest-levenshtein'

const MIN_QUOTE_LENGTH = 3

function normalizeWithMap(text) {
  const chars = []
  const starts = []
  const ends = []
  let lastWasSpace = true
  let i = 0

  for (const original of text) {
    const length = original.length
    let ch = original
    if (ch === '\u2018' || ch === '\u2019') ch = "'"
    else if (ch === '\u201C' || ch === '\u201D') ch = '"'

    if (/\s/.test(ch)) {
      if (!lastWasSpace) {
        chars.push(' ')
        starts.push(i)
        ends.push(i + length)
        lastWasSpace = true
      }
    } else {
      for (const c of ch.normalize('NFKC').toLowerCase()) {
        chars.push(c)
        starts.push(i)
        ends.push(i + length)
      }
      lastWasSpace = false
    }
    i += length
  }

  while (chars.length && chars[chars.length - 1] === ' ') {
    chars.pop()
    starts.pop()
    ends.pop()
  }

  return { text: chars.join(''), starts, ends }
}

function allowedTypos(length) {
  if (length < 8) return 0
  return Math.min(2, Math.floor(length / 8))
}

export function findQuote(original, quote) {
  if (typeof original !== 'string' || typeof quote !== 'string') {
    return { found: false }
  }

  const haystack = normalizeWithMap(original)
  const needle = normalizeWithMap(quote).text

  if (needle.length < MIN_QUOTE_LENGTH || haystack.text.length === 0) {
    return { found: false }
  }

  const exactAt = haystack.text.indexOf(needle)
  if (exactAt >= 0) {
    return {
      found: true,
      method: 'exact',
      start: haystack.starts[exactAt],
      end: haystack.ends[exactAt + needle.length - 1],
    }
  }

  const allowed = allowedTypos(needle.length)
  if (allowed === 0) return { found: false }

  let best = null
  for (let size = needle.length - 1; size <= needle.length + 1; size++) {
    if (size < 1 || size > haystack.text.length) continue
    for (let at = 0; at + size <= haystack.text.length; at++) {
      const d = distance(needle, haystack.text.slice(at, at + size))
      if (d <= allowed && (best === null || d < best.d)) {
        best = { d, at, size }
      }
    }
  }

  if (!best) return { found: false }

  return {
    found: true,
    method: 'near',
    start: haystack.starts[best.at],
    end: haystack.ends[best.at + best.size - 1],
  }
}