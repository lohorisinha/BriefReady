import { useMemo } from 'react'
import { collectReadings } from '../lib/readings'

export default function ReadingsPane({ vague }) {
  const items = useMemo(() => collectReadings(vague), [vague])

  if (items.length === 0) return null

  return (
    <section className="mt-6" aria-labelledby="readings-title">
      <h3 id="readings-title" className="pane-title">
        Possible readings
      </h3>
      <p className="notice mt-2">
        Suggestions only, from a fixed list. They are not the client’s words and never change the brief.
      </p>
      <ul className="receipt-list mt-3">
        {items.map((item) => (
          <li key={item.word.toLowerCase()}>
            <span className="mono text-xs">“{item.word}” could mean:</span>
            <ul className="receipt-list text-xs">
              {item.readings.map((reading) => (
                <li key={reading}>{reading}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}