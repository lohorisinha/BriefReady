import { useMemo, useState } from 'react'
import OriginalPane from './OriginalPane'
import BriefPane from './BriefPane'
import ChecklistPane from './ChecklistPane'
import ReadingsPane from './ReadingsPane'
import QuestionsPane from './QuestionsPane'
import ScopeScreen from './ScopeScreen'
import ReviewGuide from './ReviewGuide'
import SlowNotice from './SlowNotice'
import { useTemplate } from '../lib/useTemplate'
import { typeLabel } from '../lib/types'
import { buildChecklist, formatBrief } from '../lib/checklist'

export default function ReviewScreen({ state, onSelect, onEdit, onSetValue, onAsk, onReply, onReceipt }) {
  const { rows, vague, text, type, activeId, notice, error, finished, masked, asked, log, replyResult } = state
  const { decisions, failed } = useTemplate(type)
  const [scopeOpen, setScopeOpen] = useState(false)
  const [copyState, setCopyState] = useState('idle')
  const settled = rows.filter((row) => row.status === 'confirmed' && !row.userValue).length
  const added = rows.filter((row) => row.userValue).length
  const total = rows.length || 12
  const canReceipt = finished && rows.length > 0
  const canScope = canReceipt && settled > 0

  const traceRows = useMemo(
    () => rows.map((row) => (row.userValue ? { ...row, start: null, end: null } : row)),
    [rows]
  )

  async function copyBrief() {
    const brief = formatBrief(buildChecklist(rows, decisions), typeLabel(type))
    try {
      await navigator.clipboard.writeText(brief)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    setTimeout(() => setCopyState('idle'), 2500)
  }

  if (scopeOpen) return <ScopeScreen state={state} onBack={() => setScopeOpen(false)} />

  return (
    <section className="mx-auto max-w-6xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mono text-xs">[ 02 ] // Review</p>
          <p className="mono mt-1 text-sm" aria-live="polite">
            {typeLabel(type)} · {settled} / {total} decisions settled
            {added ? ` · ${added} added by you` : ''}
            {finished ? '' : ' · checking'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn--ghost" onClick={onEdit}>
            Edit request
          </button>
          <button type="button" className="btn btn--ghost" disabled={!canScope} onClick={() => setScopeOpen(true)}>
            Scope Lock
          </button>
          <button type="button" className="btn" disabled={!canReceipt} onClick={onReceipt}>
            View receipt
          </button>
        </div>
      </div>

      <ReviewGuide />

      {finished ? null : <SlowNotice />}

      {masked ? (
        <p role="status" className="notice mt-4">
          Masked before sending: {masked}. The Original pane shows the text exactly as it was sent.
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="notice mt-4">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="notice mt-4">
          {error}
        </p>
      ) : null}

      <div className="split mt-6">
        <div className="pane">
          <h2 className="pane-title">Original</h2>
          <OriginalPane text={text} rows={traceRows} vague={vague} activeId={activeId} onSelect={onSelect} />
        </div>
        <div className="pane">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="pane-title">Brief</h2>
            <div className="flex items-center gap-3">
              <span role="status" className="mono muted text-xs">
                {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed, select the text instead' : ''}
              </span>
              <button type="button" className="btn btn--small" disabled={!canReceipt} onClick={copyBrief}>
                Copy brief
              </button>
            </div>
          </div>
          <BriefPane
            rows={rows}
            decisions={decisions}
            asked={asked}
            finished={finished}
            activeId={activeId}
            onSelect={onSelect}
            onSetValue={onSetValue}
          />
          {finished ? <ChecklistPane rows={rows} decisions={decisions} /> : null}
          {finished ? <ReadingsPane vague={vague} /> : null}
        </div>
      </div>

      <QuestionsPane
        rows={rows}
        decisions={decisions}
        failed={failed}
        finished={finished}
        asked={asked}
        log={log}
        replyResult={replyResult}
        onAsk={onAsk}
        onReply={onReply}
      />
    </section>
  )
}