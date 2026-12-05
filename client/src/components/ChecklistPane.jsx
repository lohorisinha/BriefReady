import { useMemo } from 'react'
import Mark from './Mark'
import { buildChecklist } from '../lib/checklist'

export default function ChecklistPane({ rows, decisions }) {
  const { agreed, open } = useMemo(() => buildChecklist(rows, decisions), [rows, decisions])

  if (agreed.length === 0 && open.length === 0) return null

  return (
    <section className="mt-6" aria-labelledby="checklist-title">
      <h3 id="checklist-title" className="pane-title">
        Deliverables checklist
      </h3>
      <p className="notice mt-2">
        Built only from what the client said. Anything not settled is marked To be confirmed. It updates when you edit
        a line or apply a client reply.
      </p>

      <h4 className="mono mt-4 text-xs">Agreed with the client ({agreed.length})</h4>
      {agreed.length ? (
        <ul className="ledger mt-2">
          {agreed.map((item) => (
            <li key={item.id} className="ledger-item">
              <div className="ledger-row">
                <span className="mono text-xs" aria-hidden="true">
                  ✓
                </span>
                <span>
                  <span className="ledger-label">{item.label}</span>
                  {item.value ? <span className="ledger-value">{item.value}</span> : null}
                  {item.quote ? <span className="ledger-quote">“{item.quote}”</span> : null}
                  <span className="ledger-note">
                    Source: {item.source}
                    {item.aiRead ? ', read by AI, quote checked by code' : ''}
                  </span>
                </span>
                <Mark status="confirmed" />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mono muted mt-2 text-xs">Nothing is agreed yet.</p>
      )}

      <h4 className="mono mt-4 text-xs">To be confirmed ({open.length})</h4>
      {open.length ? (
        <ul className="ledger mt-2">
          {open.map((item) => (
            <li key={item.id} className="ledger-item">
              <div className="ledger-row">
                <span className="mono text-xs" aria-hidden="true">
                  ☐
                </span>
                <span>
                  <span className="ledger-label">{item.label}</span>
                  <span className="ledger-value">To be confirmed</span>
                  {item.quote ? <span className="ledger-quote">“{item.quote}”</span> : null}
                  {item.note ? <span className="ledger-note">{item.note}</span> : null}
                  {item.userValue ? (
                    <span className="ledger-note">Added by you, not the client’s words: {item.userValue}</span>
                  ) : null}
                </span>
                <Mark status={item.status} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mono muted mt-2 text-xs">Nothing left to confirm.</p>
      )}
    </section>
  )
}