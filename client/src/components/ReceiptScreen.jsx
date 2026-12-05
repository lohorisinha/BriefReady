import { useMemo } from 'react'
import Mark from './Mark'
import { typeLabel } from '../lib/types'

const AI_REPLY_USE =
  'Some client replies were read by a Groq-hosted language model. Code checked every quote it returned against the reply text, and its summaries are not verified.'

export default function ReceiptScreen({ state, onBack, onReset }) {
  const { rows, text, mode, masked, log, replies, type } = state
  const generated = useMemo(() => new Date().toLocaleString(), [])
  const isExample = mode === 'example'
  const isLive = mode === 'live'
  const usedAi = Boolean(replies?.some((item) => item.via === 'ai'))

  const counts = useMemo(() => {
    const untouched = rows.filter((row) => !row.userValue)
    return {
      confirmed: untouched.filter((row) => row.status === 'confirmed').length,
      unclear: untouched.filter((row) => row.status === 'unclear').length,
      missing: untouched.filter((row) => row.status === 'missing').length,
      added: rows.filter((row) => row.userValue).length,
    }
  }, [rows])

  const open = useMemo(() => rows.filter((row) => row.userValue || row.status !== 'confirmed'), [rows])
  const fromReplies = useMemo(() => rows.filter((row) => row.replyQuote && !row.userValue).length, [rows])
  const fromAi = useMemo(
    () => rows.filter((row) => row.replyQuote && row.via === 'ai' && !row.userValue).length,
    [rows]
  )

  let source = 'No model output, rule-based checks only'
  let aiUse = 'AI use: the model could not be used for the analysis, so only rule-based checks ran on the request.'
  if (isLive) {
    source = 'Analysis by Groq'
    aiUse = 'AI use: the analysis was produced by a Groq-hosted language model.'
  }
  if (isExample) {
    source = 'Prebuilt example, no model used'
    aiUse = 'AI use: none for the brief itself. It is a prebuilt example and no model was called for it.'
  }
  if (usedAi) aiUse = `${aiUse} ${AI_REPLY_USE}`
  else if (!isLive) aiUse = `${aiUse} No model read any client reply.`

  function handleReset() {
    if (window.confirm('Clear this brief from this browser and start over?')) onReset()
  }

  return (
    <section className="receipt">
      <p className="mono text-xs">[ 04 ] // Receipt</p>
      <h1 className="display mt-3 text-6xl leading-none">Brief receipt</h1>

      <div className="receipt-meta mono muted text-xs">
        <span>Generated {generated}</span>
        <span>Project type: {typeLabel(type)}</span>
        <span>Mode: {mode ?? 'unknown'}</span>
        <span>{source}</span>
        {fromReplies ? (
          <span>
            {fromReplies} {fromReplies === 1 ? 'line' : 'lines'} settled from client replies
            {fromAi ? `, ${fromAi} read by AI` : ''}
          </span>
        ) : null}
      </div>

      <div className="receipt-summary">
        <div className="receipt-stat">
          <span className="receipt-stat-number">{counts.confirmed}</span>
          <span className="mono text-xs">confirmed</span>
        </div>
        <div className="receipt-stat">
          <span className="receipt-stat-number">{counts.unclear}</span>
          <span className="mono text-xs">unclear</span>
        </div>
        <div className="receipt-stat">
          <span className="receipt-stat-number">{counts.missing}</span>
          <span className="mono text-xs">missing</span>
        </div>
        <div className="receipt-stat">
          <span className="receipt-stat-number">{counts.added}</span>
          <span className="mono text-xs">added by you</span>
        </div>
      </div>

      <div className="receipt-section">
        <h2 className="pane-title">Brief</h2>
        <ol className="ledger">
          {rows.map((row, index) => {
            const edited = Boolean(row.userValue)
            const status = edited ? 'user' : row.status
            const aiRead = !edited && row.via === 'ai' && Boolean(row.replyQuote)
            const value = edited ? row.userValue : aiRead ? `“${row.replyQuote}”` : row.value

            return (
              <li key={row.id} className="ledger-item receipt-row">
                <div className="ledger-row">
                  <span className="mono text-xs">{String(index + 1).padStart(2, '0')}</span>
                  <span>
                    <span className="ledger-label">{row.label}</span>
                    {!edited && row.status === 'missing' ? <span className="ledger-quote">To be confirmed</span> : null}
                    {value && (edited || aiRead || row.status !== 'missing') ? (
                      <span className="ledger-value">{value}</span>
                    ) : null}
                    {aiRead && row.value ? (
                      <span className="ledger-note">AI summary, not verified: {row.value}</span>
                    ) : null}
                    {!edited && row.quote ? <span className="ledger-quote">“{row.quote}”</span> : null}
                    {!edited && row.note ? <span className="ledger-note">{row.note}</span> : null}
                    {edited ? <span className="ledger-note">Added by you. Not the client’s words.</span> : null}
                  </span>
                  <Mark status={status} />
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="receipt-section">
        <h2 className="pane-title">Still open</h2>
        {open.length ? (
          <ul className="receipt-list">
            {open.map((row) => (
              <li key={row.id}>{row.label}</li>
            ))}
          </ul>
        ) : (
          <p>Nothing open. Every decision is confirmed in the client’s own words.</p>
        )}
      </div>

      {log?.length ? (
        <div className="receipt-section">
          <h2 className="pane-title">Change log</h2>
          <ol className="receipt-list receipt-notes">
            {log.map((entry, i) => (
              <li key={`${entry.at}-${entry.id}-${i}`}>
                <span className="mono">{new Date(entry.at).toLocaleString()}</span> {entry.label}: {entry.from} to{' '}
                {entry.to}. Client wrote “{entry.quote}”.
                {entry.via === 'ai' ? ' Read by AI, quote checked by code.' : ''}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {replies?.length ? (
        <div className="receipt-section">
          <h2 className="pane-title">Client replies (masked)</h2>
          {replies.map((item, i) => (
            <div key={`${item.at}-${i}`} className="mt-3">
              <p className="mono muted text-xs">
                {new Date(item.at).toLocaleString()}
                {item.via === 'ai' ? ' · read by AI' : ''}
              </p>
              <p className="original-text receipt-original">{item.text}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="receipt-section">
        <h2 className="pane-title">{masked ? 'Request as sent (masked)' : 'Original request'}</h2>
        <p className="original-text receipt-original">{text}</p>
      </div>

      <div className="receipt-section receipt-notes">
        <h2 className="pane-title">How to read this</h2>
        <p>
          Quotes are checked by code against the request text, so they exist in the client’s words. Values are a
          summary and are not verified. A line marked added by you is your own note and is not counted as settled.{' '}
          {masked ? `Masked before sending: ${masked}.` : 'Nothing was masked in this request.'}
        </p>
        {fromReplies ? (
          <p>
            Lines settled from a client reply were matched against the reply text shown above, not the original
            request. The change log lists every line a reply changed.
          </p>
        ) : null}
        {fromAi ? (
          <p>
            For lines read by AI, the quote is shown as the main text because code verified it. The AI’s own summary
            sits underneath and is not verified.
          </p>
        ) : null}
        <p>{aiUse}</p>
      </div>

      <div className="receipt-actions no-print">
        <button type="button" className="btn" onClick={() => window.print()}>
          Print or save as PDF
        </button>
        <button type="button" className="btn btn--ghost" onClick={onBack}>
          Back to review
        </button>
        <button type="button" className="btn btn--ghost" onClick={handleReset}>
          Start new brief
        </button>
        <p className="mono muted text-xs">This brief is saved in this browser only.</p>
      </div>
    </section>
  )
}