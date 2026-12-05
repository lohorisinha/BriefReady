export const EFFORT_LABELS = {
  low: 'LOW EFFORT',
  medium: 'MEDIUM EFFORT',
  high: 'HIGH EFFORT',
}

function r(text, effort) {
  return { text, effort }
}

const GROUPS = [
  {
    words: ['modern'],
    readings: [
      r('A clean, current look with plenty of white space', 'low'),
      r('Bold colours, large type or animation', 'high'),
      r('Built with up-to-date technology', 'medium'),
    ],
  },
  {
    words: ['simple'],
    readings: [
      r('Few pages and little content', 'low'),
      r('A minimal design with few elements', 'low'),
      r('Easy for visitors to use, whatever the size', 'medium'),
    ],
  },
  {
    words: ['quickly', 'quick', 'asap', 'urgent', 'soon', 'jaldi chahiye', 'jaldi', 'turant', 'fatafat', 'taratari'],
    readings: [
      r('A fixed date within days', 'high'),
      r('Within a few weeks', 'medium'),
      r('Before a specific event, still to be named', 'medium'),
    ],
  },
  {
    words: ['fast'],
    readings: [r('Delivered soon', 'medium'), r('Pages that load quickly', 'medium')],
  },
  {
    words: ['clean', 'minimal'],
    readings: [
      r('Lots of white space and few elements', 'low'),
      r('A plain layout with little decoration', 'low'),
      r('Tidy content that is easy to scan', 'medium'),
    ],
  },
  {
    words: ['nice', 'good', 'attractive', 'badhiya', 'accha', 'sundor'],
    readings: [
      r('Matches the client’s own taste, to be shown with examples', 'medium'),
      r('Looks like sites the client admires', 'high'),
      r('Looks polished by general standards', 'medium'),
    ],
  },
  {
    words: ['professional'],
    readings: [
      r('A corporate look with neutral colours and formal wording', 'medium'),
      r('Trustworthy, with clear contact and about details', 'low'),
      r('Well finished and free of errors', 'medium'),
    ],
  },
  {
    words: ['user-friendly'],
    readings: [
      r('Simple navigation and clear buttons', 'low'),
      r('Works well on phones', 'medium'),
      r('Usable by visitors who are not technical', 'high'),
    ],
  },
  {
    words: ['premium'],
    readings: [
      r('A luxury look with high-quality photos and refined type', 'high'),
      r('Positioned at a higher price', 'medium'),
      r('Better quality of service shown on the page', 'medium'),
    ],
  },
]

const BY_WORD = new Map()
for (const group of GROUPS) {
  for (const word of group.words) BY_WORD.set(word, group)
}

export function readingsFor(word) {
  if (typeof word !== 'string') return null
  return BY_WORD.get(word.toLowerCase().trim())?.readings ?? null
}

export function collectReadings(vague) {
  const seen = new Set()
  const out = []

  for (const flag of vague ?? []) {
    const key = flag.word.toLowerCase().trim()
    if (seen.has(key)) continue
    const readings = readingsFor(key)
    if (!readings) continue
    seen.add(key)
    out.push({ word: flag.word, readings })
  }

  return out
}