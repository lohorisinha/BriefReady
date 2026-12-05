import { useMemo } from 'react'
import Mark from './Mark'
import { typeLabel } from '../lib/types'

export default function ScopeScreen({ state, onBack }) {
  const { rows, replies, type } = state
  const generated = useMemo(() => new Date().toLocaleString(), [])
  const agreed = useMemo(() => rows.filter((row) => row.status === 'confirmed' && !row.userValue), [rows])
  const open = useMemo(() => rows.filter((row) => row.userValue || row.status !== 'confirmed'), [rows])
  const usedAi = Boolean(replies?.some((item) => item.via === 'ai'))

  return (
    <section className="receipt">
      <p className="mono text-xs">[ 05 ] // Scope Lock</p>
      <h1 className="display mt-3 text-6xl leading-none">Agreed scope</h1>

      <div className="receipt-meta mono muted text-xs">
        <span>Generated {generated}</span>
        <span>Project type: {typeLabel(type)}</span>
        <span>
          {agreed.length} of {rows.length} decisions agreed
        </span>
      </div>

      {open.length ? (
        <p role="status" className="notice mt-4">
          {open.length} {open.length === 1 ? 'decision is' : 'decisions are'} not agreed yet. This scope covers only
          the lines below.
        </p>
      ) : null}

      <div className="receipt-section">
        <h2 className="pane-title">Agreed</h2>
        {agreed.length ? (
          <ol className="ledger">
            {agreed.map((row, index) => {
              const fromReply = Boolean(row.replyQuote)
              const aiRead = fromReply && row.via === 'ai'
              const quote = fromReply ? row.replyQuote : row.quote
              const main = aiRead ? `“${row.replyQuote}”` : row.value

              return (
                <li key={row.id} className="ledger-item receipt-row">
                  <div className="ledger-row">
                    <span className="mono text-xs">{String(index + 1).padStart(2, '0')}</span>
                    <span>
                      <span className="ledger-label">{row.label}</span>
                      {main ? <span className="ledger-value">{main}</span> : null}
                      {quote && !aiRead ? <span className="ledger-quote">“{quote}”</span> : null}
                      <span className="ledger-note">
                        Source: {fromReply ? 'client reply' : 'original request'}
                        {aiRead ? ', read by AI, quote checked by code' : ''}
                      </span>
                    </span>
                    <Mark status="confirmed" />
                  </div>
                </li>
              )
            })}
          </ol>
        ) : (
          <p>Nothing is confirmed yet, so there is no agreed scope.</p>
        )}
      </div>

      <div className="receipt-section">
        <h2 className="pane-title">Not yet agreed</h2>
        {open.length ? (
          <ol className="ledger">
            {open.map((row, index) => (
              <li key={row.id} className="ledger-item receipt-row">
                <div className="ledger-row">
                  <span className="mono text-xs">{String(index + 1).padStart(2, '0')}</span>
                  <span>
                    <span className="ledger-label">{row.label}</span>
                    {row.userValue ? (
                      <span className="ledger-note">Your note, not the client’s words: {row.userValue}</span>
                    ) : null}
                  </span>
                  <Mark status={row.userValue ? 'user' : row.status} />
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p>Nothing open. Every decision is confirmed in the client’s own words.</p>
        )}
      </div>

      <div className="receipt-section receipt-notes">
        <h2 className="pane-title">How to read this</h2>
        <p>
          Every agreed line is tied to a quote that code found in the client’s own words. Lines you added yourself
          and lines marked unclear or missing are not part of the agreed scope.
          {usedAi ? ' Some replies were read by a Groq-hosted model, and code checked each of those quotes.' : ''}
        </p>
      </div>

      <div className="receipt-actions no-print">
        <button type="button" className="btn" onClick={() => window.print()}>
          Print or save as PDF
        </button>
        <button type="button" className="btn btn--ghost" onClick={onBack}>
          Back to review
        </button>
      </div>
    </section>
  )
}