const VAGUE_WORDS = [
  'modern',
  'simple',
  'quickly',
  'quick',
  'fast',
  'asap',
  'urgent',
  'soon',
  'clean',
  'nice',
  'good',
  'professional',
  'attractive',
  'user-friendly',
  'minimal',
  'premium',
  'jaldi chahiye',
  'jaldi',
  'turant',
  'fatafat',
  'taratari',
  'badhiya',
  'accha',
  'sundor',
]

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}_])(?:${[...VAGUE_WORDS]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join('|')})(?![\\p{L}\\p{N}_])`,
  'giu'
)

export function findVagueWords(text) {
  if (typeof text !== 'string') return []
  return [...text.matchAll(PATTERN)].map((m) => ({
    word: m[0],
    start: m.index,
    end: m.index + m[0].length,
  }))
}