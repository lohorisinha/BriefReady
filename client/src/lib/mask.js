const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi
const INDIAN_MOBILE = /(?<!\d)(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g
const NUMBER_RUN = /(?<!\w)\+?\d[\d \t().-]{8,}\d(?!\w)/g
const TOKEN = /(\[(?:EMAIL|PHONE|NUMBER|NAME)_\d+\])/
const MAX_NAMES = 20

const LABELS = [
  ['email', 'email', 'emails'],
  ['phone', 'phone number', 'phone numbers'],
  ['number', 'long number', 'long numbers'],
  ['name', 'name', 'names'],
]

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function parseNames(raw) {
  const seen = new Set()
  const names = []

  for (const part of raw.split(/[,;\n]/)) {
    const name = part.trim().replace(/\s+/g, ' ')
    const key = name.toLowerCase()
    if (name.length < 2 || seen.has(key)) continue
    seen.add(key)
    names.push(name)
    if (names.length === MAX_NAMES) break
  }

  return names
}

export function maskText(text, names = []) {
  const maps = { EMAIL: new Map(), PHONE: new Map(), NUMBER: new Map(), NAME: new Map() }

  const token = (kind, key) => {
    const map = maps[kind]
    if (!map.has(key)) map.set(key, map.size + 1)
    return `[${kind}_${map.get(key)}]`
  }

  let out = text.replace(EMAIL, (match) => token('EMAIL', match.toLowerCase()))

  out = out.replace(INDIAN_MOBILE, (match) => token('PHONE', match.replace(/\D/g, '').slice(-10)))

  out = out.replace(NUMBER_RUN, (match) => {
    const digits = match.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 19) return match
    if (match.startsWith('+') && digits.length <= 15) return token('PHONE', digits.slice(-10))
    return token('NUMBER', digits)
  })

  for (const name of [...names].sort((a, b) => b.length - a.length)) {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(name)}(?![\\p{L}\\p{N}_])`, 'giu')
    const key = name.toLowerCase()

    out = out
      .split(TOKEN)
      .map((part, index) => (index % 2 === 1 ? part : part.replace(pattern, () => token('NAME', key))))
      .join('')
  }

  const counts = {
    email: maps.EMAIL.size,
    phone: maps.PHONE.size,
    number: maps.NUMBER.size,
    name: maps.NAME.size,
  }

  return { text: out, counts, total: counts.email + counts.phone + counts.number + counts.name }
}

export function describeMask(counts) {
  const parts = LABELS.filter(([key]) => counts[key] > 0).map(
    ([key, one, many]) => `${counts[key]} ${counts[key] === 1 ? one : many}`
  )
  return parts.length ? parts.join(', ') : null
}