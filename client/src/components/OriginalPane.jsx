import { useMemo } from 'react'

function buildSegments(text, rows, vague) {
  const spans = rows
    .filter((row) => row.start !== null && row.end !== null)
    .map((row) => ({ start: row.start, end: row.end, id: row.id }))

  const cuts = new Set([0, text.length])
  for (const span of spans) {
    cuts.add(span.start)
    cuts.add(span.end)
  }
  for (const flag of vague) {
    cuts.add(flag.start)
    cuts.add(flag.end)
  }

  const points = [...cuts].filter((p) => p >= 0 && p <= text.length).sort((a, b) => a - b)
  const segments = []

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i]
    const end = points[i + 1]
    if (start === end) continue

    segments.push({
      start,
      text: text.slice(start, end),
      ids: spans.filter((s) => s.start <= start && s.end >= end).map((s) => s.id),
      vague: vague.some((v) => v.start <= start && v.end >= end),
    })
  }

  return segments
}

export default function OriginalPane({ text, rows, vague, activeId, onSelect }) {
  const segments = useMemo(() => buildSegments(text, rows, vague), [text, rows, vague])

  return (
    <p className="original-text">
      {segments.map((segment) => {
        const active = activeId !== null && segment.ids.includes(activeId)
        const className = [
          'seg',
          segment.ids.length ? 'seg--source' : '',
          active ? 'seg--active' : '',
          segment.vague ? 'seg--vague' : '',
        ]
          .filter(Boolean)
          .join(' ')

        if (segment.ids.length) {
          return (
            <button
              key={segment.start}
              type="button"
              className={className}
              aria-pressed={active}
              onClick={() => onSelect(active ? null : segment.ids[0])}
            >
              {segment.text}
            </button>
          )
        }

        return (
          <span key={segment.start} className={className}>
            {segment.text}
          </span>
        )
      })}
    </p>
  )
}