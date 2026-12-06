import { useEffect } from 'react'
import { useBrief } from './lib/useBrief'
import { warmServer } from './lib/warmup'
import InputScreen from './components/InputScreen'
import ReviewScreen from './components/ReviewScreen'
import ReceiptScreen from './components/ReceiptScreen'

function describeAiUse(phase, mode, usedAi) {
  if (phase === 'input') {
    return 'AI use: Analyse sends the masked text to a Groq-hosted model. Pre-checked examples use no model.'
  }

  let text
  if (mode === 'live') text = 'AI use: the analysis ran on a Groq-hosted model.'
  else if (mode === 'example') text = 'AI use: none for the brief, it is a prebuilt example.'
  else if (mode === 'rules-only') text = 'AI use: the model was unavailable, only rule-based checks ran.'
  else text = 'AI use: the analysis uses a Groq-hosted model when it is available.'

  if (usedAi) text += ' Some client replies were read by the model, and code checked every quote.'
  return text
}

export default function App() {
  const {
    state,
    setText,
    setNames,
    setProjectType,
    analyse,
    openExample,
    edit,
    select,
    setUserValue,
    setAsked,
    sendClientReply,
    showReceipt,
    backToReview,
    reset,
  } = useBrief()

  useEffect(() => {
    warmServer()
  }, [])

  const usedAi = state.replies.some((item) => item.via === 'ai')

  let status = 'Paste · Review'
  if (state.phase === 'review') {
    if (state.mode === 'live') status = 'Mode: live · Model: Groq'
    else if (state.mode === 'example') status = 'Mode: example · No model'
    else status = `Mode: ${state.mode ?? 'working'} · No model output`
    if (usedAi) status += ' · Replies read by AI'
  }
  if (state.phase === 'receipt') status = usedAi ? 'Receipt · Replies read by AI' : 'Receipt'

  return (
    <>
      <a href="#main" className="skip-link no-print">
        Skip to content
      </a>
      <header className="header no-print">
        <span className="mono text-sm">[ BriefReady ]</span>
        <span className="mono muted text-xs">{status}</span>
      </header>
      <main id="main">
        {state.phase === 'input' ? (
          <InputScreen
            text={state.text}
            names={state.names}
            type={state.type}
            error={state.error}
            onChange={setText}
            onNamesChange={setNames}
            onTypeChange={setProjectType}
            onAnalyse={analyse}
            onOpenExample={openExample}
          />
        ) : null}
        {state.phase === 'review' ? (
          <ReviewScreen
            state={state}
            onSelect={select}
            onEdit={edit}
            onSetValue={setUserValue}
            onAsk={setAsked}
            onReply={sendClientReply}
            onReceipt={showReceipt}
          />
        ) : null}
        {state.phase === 'receipt' ? <ReceiptScreen state={state} onBack={backToReview} onReset={reset} /> : null}
      </main>
      <footer className="footer no-print">
        <span className="mono text-xs">BriefReady · Team Asterisk · We Code Coders</span>
        <span className="mono muted text-xs">{describeAiUse(state.phase, state.mode, usedAi)}</span>
      </footer>
    </>
  )
}