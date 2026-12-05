import { useMemo, useState } from 'react'
import Mark from './Mark'

const LETTERS = 'abcdefgh'
const MAX_REPLY = 2000

const REASONS = {
  no_number: 'no question number',
  unknown_question: 'no question with that number',
  unknown_option: 'no option with that letter',
  duplicate: 'that question was answered twice',
  empty: 'nothing after the number',
  already_confirmed: 'already confirmed in the client’s own words',
  question_only: 'the question was repeated without an answer',
  ambiguous: 'several options are listed, keep only the one the client chose',
  unverified: 'the quote could not be found in the client’s reply',
}

function buildQuestions(rows, decisions) {
  const byId = new Map(decisions.map((decision) => [decision.id, decision]))

  return rows
    .filter((row) => row.status !== 'checking' && (row.status !== 'confirmed' || row.userValue))
    .map((row) => ({ row, decision: byId.get(row.id) }))
    .filter((item) => item.decision)
    .sort((a, b) => a.decision.priority - b.decision.priority)
}

function formatForClient(items) {
  const lines = ['Hi, a few quick questions so I get this right:', '']

  items.forEach(({ decision }, index) => {
    lines.push(`${index + 1}. ${decision.question}`)
    ;(decision.options ?? []).forEach((option, i) => {
      lines.push(`   ${LETTERS[i]}) ${option}`)
    })
    lines.push('')
  })

  lines.push('You can reply like: 1b, 2a, 3 Friday')
  return lines.join('\n')
}

function numberFor(id, index, asked) {
  const at = asked.indexOf(id)
  return at >= 0 ? at + 1 : asked.length + index + 1
}

export default function QuestionsPane({
  rows,
  decisions,
  failed,
  finished,
  asked,
  log,
  replyResult,
  onAsk,
  onReply,
}) {
  const [copyState, setCopyState] = useState('idle')
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(null)
  const [replyError, setReplyError] = useState(null)
  const items = useMemo(() => buildQuestions(rows, decisions), [rows, decisions])

  if (!finished) return null

  async function copyAll() {
    onAsk(items.map(({ row }) => row.id))
    try {
      await navigator.clipboard.writeText(formatForClient(items))
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    setTimeout(() => setCopyState('idle'), 2500)
  }

  async function submitReply(via) {
    if (!reply.trim() || busy) return

    const current = items.map(({ row }) => row.id)
    const open = asked.length ? asked : current

    setBusy(via)
    setReplyError(null)
    if (!asked.length) onAsk(current)

    try {
      const body = await onReply(reply, open, via)
      if (body.changes.length) setReply('')
    } catch (err) {
      setReplyError(err.message)
    } finally {
      setBusy(null)
    }
  }

  function handleReplyKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') submitReply('rules')
  }

  return (
    <section className="questions mt-10" aria-labelledby="questions-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mono text-xs">[ 03 ] // Questions</p>
          <h2 id="questions-title" className="display mt-1 text-4xl leading-none">
            Ask the client
          </h2>
        </div>
        {items.length ? (
          <div className="flex items-center gap-3">
            <span role="status" className="mono muted text-xs">
              {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed, select the text instead' : ''}
            </span>
            <button type="button" className="btn" onClick={copyAll}>
              Copy all questions
            </button>
          </div>
        ) : null}
      </div>

      {failed ? (
        <p role="alert" className="notice mt-4">
          The question list could not be loaded. Check that the server is running.
        </p>
      ) : null}

      {!failed && items.length === 0 ? (
        <p className="notice mt-4">Nothing left to ask. Every decision is confirmed in the client’s own words.</p>
      ) : null}

      {items.length ? (
        <ol className="question-list mt-6">
          {items.map(({ row, decision }, index) => (
            <li key={row.id} className="question-item">
              <span className="mono text-xs">{String(numberFor(row.id, index, asked)).padStart(2, '0')}</span>
              <div>
                <p className="question-text">{decision.question}</p>
                <p className="mono muted mt-1 text-xs">{row.label}</p>
                {row.userValue ? <p className="ledger-note">You noted: {row.userValue}</p> : null}
                <ul className="option-list">
                  {(decision.options ?? []).map((option, i) => (
                    <li key={option}>
                      <span className="mono text-xs">{LETTERS[i]})</span> {option}
                    </li>
                  ))}
                </ul>
              </div>
              <Mark status={row.userValue ? 'user' : row.status} />
            </li>
          ))}
        </ol>
      ) : null}

      {items.length && !failed ? (
        <div className="mt-8">
          <label htmlFor="client-reply" className="mono block text-xs">
            Paste the client’s reply
          </label>
          <textarea
            id="client-reply"
            className="textarea mt-2"
            rows={3}
            maxLength={MAX_REPLY}
            value={reply}
            placeholder="1b, 2a, 3 Friday"
            onChange={(event) => setReply(event.target.value)}
            onKeyDown={handleReplyKeyDown}
          />
          <p className="mono muted mt-2 text-xs">
            Numbers match the Questions list above, not the brief rows. A letter picks that option. Anything else after
            a number is taken as the client’s own words. If the client pasted the questions back, keep only the one
            option line they chose under each. Emails, phone numbers and listed names are masked.
          </p>
          <p className="mono muted mt-2 text-xs">
            Apply reply uses rules only. Read with AI sends the masked reply to Groq for free-form answers. Code checks
            every quote it returns against the reply, and unverified ones are dropped.
          </p>
          {replyError ? (
            <p role="alert" className="form-error mt-2">
              {replyError}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn"
              disabled={!reply.trim() || Boolean(busy)}
              onClick={() => submitReply('rules')}
            >
              {busy === 'rules' ? 'Applying…' : 'Apply reply'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={!reply.trim() || Boolean(busy)}
              onClick={() => submitReply('ai')}
            >
              {busy === 'ai' ? 'Reading…' : 'Read with AI'}
            </button>
          </div>
        </div>
      ) : null}

      {replyResult ? (
        <div className="mt-4" role="status">
          <p className="mono text-xs">
            Applied to {replyResult.applied} {replyResult.applied === 1 ? 'line' : 'lines'}.
          </p>
          {replyResult.skipped.length ? (
            <ul className="receipt-list text-xs">
              {replyResult.skipped.map((item, i) => (
                <li key={`${item.fragment}-${i}`}>
                  Skipped “{item.fragment}”: {REASONS[item.reason] ?? item.reason}.
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {log.length ? (
        <div className="receipt-section">
          <h3 className="pane-title">Change log</h3>
          <ol className="receipt-list text-xs">
            {log.map((entry, i) => (
              <li key={`${entry.at}-${entry.id}-${i}`}>
                <span className="mono">{new Date(entry.at).toLocaleTimeString()}</span> {entry.label}: {entry.from} to{' '}
                {entry.to}. Client wrote “{entry.quote}”.
                {entry.via === 'ai' ? ' Read by AI, quote checked by code.' : ''}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  )
}