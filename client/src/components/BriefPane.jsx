import { useMemo, useState } from 'react'
import Mark from './Mark'
import QTag from './QTag'
import { resolveChoice } from '../lib/options'
import { questionNumbers } from '../lib/questions'

const MAX_VALUE = 300
const LETTERS = 'abcdefgh'

export default function BriefPane({ rows, decisions, asked, finished, activeId, onSelect, onSetValue }) {
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState('')
  const [formError, setFormError] = useState(null)
  const numbers = useMemo(
    () => (finished ? questionNumbers(rows, decisions, asked) : new Map()),
    [finished, rows, decisions, asked]
  )

  function startEdit(row) {
    setEditingId(row.id)
    setDraft(row.userValue || (row.status === 'missing' ? '' : row.value))
    setFormError(null)
  }

  function cancelEdit() {
    setEditingId(null)
    setDraft('')
    setFormError(null)
  }

  function saveEdit(row) {
    const decision = decisions.find((item) => item.id === row.id)
    const result = resolveChoice(draft, decision?.options ?? [])

    if (result?.error) {
      setFormError(result.error)
      return
    }

    onSetValue(row.id, result ? result.value : draft)
    cancelEdit()
  }

  function handleKeyDown(event, row) {
    if (event.key === 'Escape') cancelEdit()
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') saveEdit(row)
  }

  return (
    <ol className="ledger">
      {rows.map((row, index) => {
        const edited = Boolean(row.userValue)
        const status = edited ? 'user' : row.status
        const selectable = !edited && row.quote !== null
        const active = row.id === activeId
        const editing = row.id === editingId
        const canEdit = row.status !== 'checking'
        const className = `ledger-row${active ? ' ledger-row--active' : ''}`
        const aiRead = !edited && row.via === 'ai' && Boolean(row.replyQuote)
        const showValue = edited || aiRead || (row.value && row.status !== 'missing' && row.status !== 'checking')
        const value = edited ? row.userValue : aiRead ? `“${row.replyQuote}”` : row.value
        const options = decisions.find((item) => item.id === row.id)?.options ?? []

        const content = (
          <>
            <span className="mono text-xs">{String(index + 1).padStart(2, '0')}</span>
            <span>
              <span className="ledger-label">{row.label}</span>
              {numbers.has(row.id) ? <QTag number={numbers.get(row.id)} /> : null}
              {row.status === 'checking' ? <span className="ledger-quote">checking…</span> : null}
              {!edited && row.status === 'missing' ? <span className="ledger-quote">To be confirmed</span> : null}
              {showValue ? <span className="ledger-value">{value}</span> : null}
              {aiRead && row.value ? (
                <span className="ledger-note">AI summary, not verified: {row.value}</span>
              ) : null}
              {!edited && row.quote ? <span className="ledger-quote">“{row.quote}”</span> : null}
              {!edited && row.note ? <span className="ledger-note">{row.note}</span> : null}
            </span>
            <Mark status={status} />
          </>
        )

        return (
          <li key={row.id} className="ledger-item">
            {selectable ? (
              <button
                type="button"
                className={className}
                aria-pressed={active}
                onClick={() => onSelect(active ? null : row.id)}
              >
                {content}
              </button>
            ) : (
              <div className={className}>{content}</div>
            )}

            {canEdit && editing ? (
              <div className="ledger-actions">
                <label htmlFor={`edit-${row.id}`} className="mono text-xs">
                  Your note for {row.label}
                </label>
                <textarea
                  id={`edit-${row.id}`}
                  className="textarea"
                  rows={2}
                  maxLength={MAX_VALUE}
                  value={draft}
                  autoFocus
                  onFocus={(event) => event.target.select()}
                  onChange={(event) => {
                    setDraft(event.target.value)
                    setFormError(null)
                  }}
                  onKeyDown={(event) => handleKeyDown(event, row)}
                />
                {options.length ? (
                  <ul className="choice-hint">
                    {options.map((option, i) => (
                      <li key={option}>
                        <span className="mono text-xs">{LETTERS[i]})</span> {option}
                      </li>
                    ))}
                    <li className="mono muted text-xs">Type a letter to pick an option, or write your own.</li>
                  </ul>
                ) : null}
                {formError ? (
                  <p role="alert" className="form-error">
                    {formError}
                  </p>
                ) : null}
                <button type="button" className="btn btn--small" onClick={() => saveEdit(row)}>
                  Save
                </button>
                <button type="button" className="btn btn--small btn--ghost" onClick={cancelEdit}>
                  Cancel
                </button>
              </div>
            ) : null}

            {canEdit && !editing ? (
              <div className="ledger-actions">
                <button
                  type="button"
                  className="btn btn--small btn--ghost"
                  aria-label={`${edited || row.status !== 'missing' ? 'Edit' : 'Add answer for'} ${row.label}`}
                  onClick={() => startEdit(row)}
                >
                  {edited || row.status !== 'missing' ? 'Edit' : 'Add answer'}
                </button>
                {edited ? (
                  <button
                    type="button"
                    className="btn btn--small btn--ghost"
                    aria-label={`Restore original for ${row.label}`}
                    onClick={() => onSetValue(row.id, '')}
                  >
                    Restore original
                  </button>
                ) : null}
              </div>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}