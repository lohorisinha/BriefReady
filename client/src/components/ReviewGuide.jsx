import { useState } from 'react'
import Mark from './Mark'
import QTag from './QTag'
import './ReviewGuide.css'

const SEEN_KEY = 'briefready:guide:v1'

function wasSeen() {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    return
  }
}

const STEPS = [
  {
    title: 'Trace a line to the client’s words',
    body: 'Click any row in the Brief, or any blue text in the Original. Both light up together, so you can see exactly which words a line came from.',
  },
  {
    title: 'Fix or fill a line yourself',
    body: 'Press Edit or Add answer on a row. Type a letter such as b to pick that option, or write your own note. Your notes are marked Added by you and never pass as the client’s words.',
  },
  {
    title: 'Ask only what is still open',
    body: 'Copy all questions at the bottom and send them to the client. Each open line carries a Q tag so you can match it to its question. When they reply with something like 1b, 2a, 3 Friday, paste it in and press Apply reply, or Read with AI for free-form answers.',
  },
  {
    title: 'Lock it in',
    body: 'Copy brief gives you the checklist as text. Scope Lock shows only what the client agreed. View receipt shows the full trail, including every change a reply made.',
  },
]

const TRY = [
  'Click a row in the Brief and watch the Original highlight',
  'Edit one line and type a letter to pick an option',
  'Paste a reply like 1b, 2a into the reply box',
  'Open Scope Lock, then View receipt',
]

export default function ReviewGuide() {
  const [open, setOpen] = useState(() => !wasSeen())

  function toggle() {
    if (open) markSeen()
    setOpen(!open)
  }

  return (
    <div className="guide no-print">
      <button
        type="button"
        className="btn btn--small btn--ghost"
        aria-expanded={open}
        aria-controls="review-guide-body"
        onClick={toggle}
      >
        {open ? 'Hide guide' : 'How to read this screen'}
      </button>

      {open ? (
        <div id="review-guide-body" className="guide-body">
          <div className="guide-grid">
            <div>
              <h2 className="pane-title">What you are looking at</h2>
              <ul className="guide-legend">
                <li>
                  <span className="seg seg--source">Blue text</span>
                  <span>The client’s own words behind a brief line.</span>
                </li>
                <li>
                  <span className="seg seg--vague">Wavy amber</span>
                  <span>A vague word like “simple” or “quick”. Possible readings are listed below the Brief.</span>
                </li>
                <li>
                  <Mark status="confirmed" />
                  <span>The client said it, and the quote was found in their text.</span>
                </li>
                <li>
                  <Mark status="unclear" />
                  <span>Mentioned, but it could mean more than one thing.</span>
                </li>
                <li>
                  <Mark status="missing" />
                  <span>Never mentioned. It becomes a question.</span>
                </li>
                <li>
                  <span>
                    <QTag number={3} />
                  </span>
                  <span>This line is question 3 in the Questions list. Reply with 3b to answer it.</span>
                </li>
                <li>
                  <Mark status="user" />
                  <span>You wrote this. It does not count as agreed.</span>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="pane-title">What to do here</h2>
              <ol className="guide-steps">
                {STEPS.map((step) => (
                  <li key={step.title}>
                    <strong>{step.title}</strong>
                    <span>{step.body}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="guide-try">
            <h2 className="pane-title">Quick tour</h2>
            <ul className="guide-try-list">
              {TRY.map((item) => (
                <li key={item}>
                  <span className="mono text-xs" aria-hidden="true">
                    ☐
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  )
}