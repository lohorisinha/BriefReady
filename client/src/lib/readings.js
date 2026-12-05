const GROUPS = [
  {
    words: ['modern'],
    readings: [
      'A clean, current look with plenty of white space',
      'Bold colours, large type or animation',
      'Built with up-to-date technology',
    ],
  },
  {
    words: ['simple'],
    readings: [
      'Few pages and little content',
      'A minimal design with few elements',
      'Easy for visitors to use, whatever the size',
    ],
  },
  {
    words: ['quickly', 'quick', 'asap', 'urgent', 'soon', 'jaldi chahiye', 'jaldi', 'turant', 'fatafat', 'taratari'],
    readings: [
      'A fixed date within days',
      'Within a few weeks',
      'Before a specific event, still to be named',
    ],
  },
  {
    words: ['fast'],
    readings: ['Delivered soon', 'Pages that load quickly'],
  },
  {
    words: ['clean', 'minimal'],
    readings: [
      'Lots of white space and few elements',
      'A plain layout with little decoration',
      'Tidy content that is easy to scan',
    ],
  },
  {
    words: ['nice', 'good', 'attractive', 'badhiya', 'accha', 'sundor'],
    readings: [
      'Matches the client’s own taste, to be shown with examples',
      'Looks like sites the client admires',
      'Looks polished by general standards',
    ],
  },
  {
    words: ['professional'],
    readings: [
      'A corporate look with neutral colours and formal wording',
      'Trustworthy, with clear contact and about details',
      'Well finished and free of errors',
    ],
  },
  {
    words: ['user-friendly'],
    readings: [
      'Simple navigation and clear buttons',
      'Works well on phones',
      'Usable by visitors who are not technical',
    ],
  },
  {
    words: ['premium'],
    readings: [
      'A luxury look with high-quality photos and refined type',
      'Positioned at a higher price',
      'Better quality of service shown on the page',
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