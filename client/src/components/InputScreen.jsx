import { useMemo } from 'react'
import Mark from './Mark'
import { EXAMPLES } from '../lib/examples'
import { describeMask, maskText, parseNames } from '../lib/mask'
import { PROJECT_TYPES } from '../lib/types'

const MAX_CHARS = 5000

export default function InputScreen({
  text,
  names,
  type,
  error,
  onChange,
  onNamesChange,
  onTypeChange,
  onAnalyse,
  onOpenExample,
}) {
  const ready = text.trim().length >= 5
  const active = EXAMPLES.find((example) => example.text === text) ?? null
  const preview = useMemo(() => maskText(text, parseNames(names)), [text, names])
  const summary = describeMask(preview.counts)

  function handleKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && ready) {
      onAnalyse(text, names)
    }
  }

  function pickExample(example) {
    onTypeChange('website')
    onChange(example.text)
  }

  return (
    <section className="mx-auto max-w-3xl px-6 py-12">
      <p className="mono text-xs">[ 01 ] // Paste</p>
      <h1 className="display mt-3 text-6xl leading-none">
        Know what’s settled. <em>Ask the rest.</em>
      </h1>
      <p className="muted mt-4 max-w-xl">
        Paste a client request or a chat thread. Every line of the brief points back to the client’s own words.
      </p>

      <ol className="steps">
        <li>
          <span className="mono text-xs">[ 01 ]</span> <strong>Paste</strong> the client’s message.
        </li>
        <li>
          <span className="mono text-xs">[ 02 ]</span> <strong>Review</strong> each line against their words.
        </li>
        <li>
          <span className="mono text-xs">[ 03 ]</span> <strong>Ask</strong> only what is still open.
        </li>
      </ol>

      <p className="mt-4 text-sm">Nothing is Confirmed unless the client’s own words back it up.</p>
      <div className="legend" aria-label="What the marks mean">
        <Mark status="confirmed" />
        <Mark status="unclear" />
        <Mark status="missing" />
      </div>

      <p className="mono mt-10 text-xs" id="project-type-label">
        Project type
      </p>
      <div className="chips mt-2" role="group" aria-labelledby="project-type-label">
        {PROJECT_TYPES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="chip"
            aria-pressed={type === item.id}
            onClick={() => onTypeChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="mono muted mt-2 text-xs">Decides which 12 decisions are checked against the request.</p>

      <label htmlFor="request" className="mono mt-6 block text-xs">
        Client request
      </label>
      <textarea
        id="request"
        className="textarea mt-2"
        rows={8}
        maxLength={MAX_CHARS}
        value={text}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="e.g. bhai ek simple site bana do, jaldi chahiye"
      />
      <p className="mono muted mt-2 text-xs">
        {text.length} / {MAX_CHARS}
      </p>

      <label htmlFor="names" className="mono mt-6 block text-xs">
        Names to hide (optional)
      </label>
      <input
        id="names"
        type="text"
        className="textarea mt-2"
        maxLength={200}
        value={names}
        onChange={(event) => onNamesChange(event.target.value)}
        placeholder="e.g. Rahul Sharma, Priya"
      />
      <p className="mono muted mt-2 text-xs">
        Emails and phone numbers are masked automatically. Names are masked only if you list them here.
      </p>
      <p role="status" className="mono mt-2 text-xs">
        {summary
          ? `Will be masked before sending: ${summary}.`
          : 'No emails, phone numbers or listed names found.'}
      </p>
      {preview.total ? (
        <details className="mt-2">
          <summary className="mono cursor-pointer text-xs">See what will be sent</summary>
          <pre className="original-text receipt-original mt-2">{preview.text}</pre>
        </details>
      ) : null}

      <p className="mono mt-6 text-xs">Try an example (synthetic website requests)</p>
      <div className="chips" role="group" aria-label="Example requests">
        {EXAMPLES.map((example) => (
          <button
            key={example.id}
            type="button"
            className="chip"
            aria-pressed={active?.id === example.id}
            onClick={() => pickExample(example)}
          >
            {example.title}
          </button>
        ))}
      </div>
      {active ? <p className="mono muted mt-2 text-xs">Tests: {active.tests}</p> : null}

      {error ? (
        <p role="alert" className="notice mt-4">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" className="btn" disabled={!ready} onClick={() => onAnalyse(text, names)}>
          Analyse
        </button>
        <button type="button" className="btn btn--ghost" disabled={!active} onClick={() => onOpenExample(active)}>
          Open pre-checked brief
        </button>
      </div>
      {active && type !== 'website' ? (
        <p className="mono muted mt-2 text-xs">The pre-checked brief is a website example, whatever type is selected.</p>
      ) : null}

      <p className="mono muted mt-6 text-xs">
        Analyse sends the masked text to Groq. The pre-checked brief makes no model call. Masking is not perfect, so
        do not paste confidential material.
      </p>
    </section>
  )
}