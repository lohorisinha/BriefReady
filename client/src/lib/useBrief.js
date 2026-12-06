import { useCallback, useEffect, useReducer, useRef } from 'react'
import { streamAnalysis } from './stream'
import { sendReply, sendReplyAi } from './reply'
import { clearSaved, loadSaved, saveBrief } from './storage'
import { buildExample } from './examples'
import { describeMask, maskText, parseNames } from './mask'
import { normaliseType } from './types'

const STEP_DELAY_MS = 140
const MAX_USER_VALUE = 300
const MAX_LOG = 100
const MAX_REPLIES = 20

const initialState = {
  phase: 'input',
  text: '',
  raw: '',
  names: '',
  type: 'website',
  masked: null,
  rows: [],
  vague: [],
  notice: null,
  mode: null,
  finished: false,
  error: null,
  activeId: null,
  asked: [],
  log: [],
  replies: [],
  replyResult: null,
}

function init() {
  const saved = loadSaved()
  if (!saved) return initialState

  return {
    ...initialState,
    phase: 'review',
    text: saved.text,
    type: saved.type,
    rows: saved.rows,
    vague: saved.vague,
    notice: saved.notice,
    mode: saved.mode,
    masked: saved.masked,
    asked: saved.asked,
    log: saved.log,
    replies: saved.replies,
    finished: true,
  }
}

function emptyRow(decision) {
  return {
    id: decision.id,
    label: decision.label,
    status: 'checking',
    value: '',
    quote: null,
    start: null,
    end: null,
    note: null,
    userValue: '',
  }
}

function applyEvent(state, event) {
  switch (event.type) {
    case 'start':
      return { ...state, rows: event.decisions.map(emptyRow) }
    case 'notice':
      return { ...state, notice: event.message }
    case 'line':
      return {
        ...state,
        rows: state.rows.map((row) =>
          row.id === event.id
            ? {
                ...row,
                status: event.status,
                value: event.value,
                quote: event.quote,
                start: event.start,
                end: event.end,
                note: event.note,
              }
            : row
        ),
      }
    case 'vague':
      return { ...state, vague: event.flags }
    case 'done':
      return { ...state, mode: event.mode, finished: true }
    case 'error':
      return { ...state, error: event.message, finished: true }
    case 'end':
      if (state.finished) return state
      return {
        ...state,
        finished: true,
        error: 'The analysis stopped early. Please try again.',
        rows: state.rows.map((row) =>
          row.status === 'checking'
            ? { ...row, status: 'missing', value: 'To be confirmed', note: 'The analysis stopped early.' }
            : row
        ),
      }
    default:
      return state
  }
}

function applyReply(state, action) {
  const via = action.via === 'ai' ? 'ai' : 'rules'
  const skipped = [...action.skipped]
  const log = [...state.log]
  let applied = 0

  const rows = state.rows.map((row) => {
    const change = action.changes.find((item) => item.id === row.id)
    if (!change) return row

    if (row.status === 'confirmed' && !row.userValue) {
      skipped.push({ fragment: change.quote, reason: 'already_confirmed' })
      return row
    }

    applied += 1
    log.push({
      at: action.at,
      id: row.id,
      label: row.label,
      from: row.userValue ? 'added by you' : row.status,
      to: change.status,
      value: change.value,
      quote: change.quote,
      via,
    })

    const replyNote =
      via === 'ai'
        ? 'Read by AI from the client reply. Quote checked by code.'
        : `Client reply: “${change.quote}”.`

    return {
      ...row,
      status: change.status,
      value: change.value,
      quote: null,
      start: null,
      end: null,
      note: [change.note, replyNote].filter(Boolean).join(' '),
      userValue: '',
      replyQuote: change.quote,
      via,
    }
  })

  return {
    ...state,
    rows,
    log: log.slice(-MAX_LOG),
    replies: [...state.replies, { at: action.at, text: action.text, via }].slice(-MAX_REPLIES),
    replyResult: { applied, skipped },
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'text':
      return { ...state, text: action.text, error: null }
    case 'names':
      return { ...state, names: action.names }
    case 'projectType':
      return { ...state, type: normaliseType(action.value) }
    case 'begin':
      return {
        ...initialState,
        phase: 'review',
        text: action.text,
        raw: action.raw,
        names: state.names,
        type: normaliseType(action.projectType),
        masked: action.masked,
      }
    case 'event':
      return applyEvent(state, action.event)
    case 'example':
      return {
        ...initialState,
        phase: 'review',
        text: action.text,
        type: 'website',
        rows: action.rows,
        vague: action.vague,
        mode: 'example',
        finished: true,
        notice: 'Pre-checked synthetic example. No model was used.',
      }
    case 'fail':
      return {
        ...state,
        phase: 'input',
        text: state.raw || state.text,
        rows: [],
        vague: [],
        masked: null,
        finished: true,
        error: action.message,
      }
    case 'select':
      return { ...state, activeId: action.id }
    case 'userValue': {
      const value = action.value.trim().slice(0, MAX_USER_VALUE)
      return {
        ...state,
        activeId: state.activeId === action.id ? null : state.activeId,
        rows: state.rows.map((row) => (row.id === action.id ? { ...row, userValue: value } : row)),
      }
    }
    case 'asked':
      return { ...state, asked: action.ids }
    case 'reply':
      return applyReply(state, action)
    case 'receipt':
      return state.finished && state.rows.length ? { ...state, phase: 'receipt', activeId: null } : state
    case 'back':
      return { ...state, phase: 'review' }
    case 'reset':
      return initialState
    case 'edit':
      return {
        ...state,
        phase: 'input',
        text: state.raw || state.text,
        raw: '',
        masked: null,
        rows: [],
        vague: [],
        notice: null,
        mode: null,
        finished: false,
        error: null,
        activeId: null,
        asked: [],
        log: [],
        replies: [],
        replyResult: null,
      }
    default:
      return state
  }
}

function stepDelay() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : STEP_DELAY_MS
}

export function useBrief() {
  const [state, dispatch] = useReducer(reducer, undefined, init)
  const queue = useRef([])
  const timer = useRef(null)
  const controller = useRef(null)

  useEffect(() => {
    const ready =
      state.phase !== 'input' &&
      state.finished &&
      !state.error &&
      state.rows.length > 0 &&
      state.rows.every((row) => row.status !== 'checking')

    if (ready) {
      saveBrief({
        text: state.text,
        type: state.type,
        rows: state.rows,
        vague: state.vague,
        notice: state.notice,
        mode: state.mode,
        masked: state.masked,
        asked: state.asked,
        log: state.log,
        replies: state.replies,
      })
    }
  }, [
    state.phase,
    state.finished,
    state.error,
    state.rows,
    state.vague,
    state.text,
    state.type,
    state.notice,
    state.mode,
    state.masked,
    state.asked,
    state.log,
    state.replies,
  ])

  const drain = useCallback(() => {
    if (timer.current) return

    const step = () => {
      const next = queue.current.shift()
      if (!next) {
        timer.current = null
        return
      }
      dispatch({ type: 'event', event: next })
      timer.current = setTimeout(step, stepDelay())
    }

    step()
  }, [])

  const stop = useCallback(() => {
    if (controller.current) controller.current.abort()
    clearTimeout(timer.current)
    timer.current = null
    queue.current = []
  }, [])

  useEffect(() => stop, [stop])

  const setText = useCallback((text) => {
    dispatch({ type: 'text', text })
  }, [])

  const setNames = useCallback((names) => {
    dispatch({ type: 'names', names })
  }, [])

  const setProjectType = useCallback((value) => {
    dispatch({ type: 'projectType', value })
  }, [])

  const analyse = useCallback(
    async (rawText, rawNames = '') => {
      const raw = rawText.trim()
      if (raw.length < 5) return

      const projectType = state.type
      const result = maskText(raw, parseNames(rawNames))

      stop()
      clearSaved()
      const current = new AbortController()
      controller.current = current
      dispatch({
        type: 'begin',
        text: result.text,
        raw,
        projectType,
        masked: describeMask(result.counts),
      })

      try {
        await streamAnalysis(
          result.text,
          projectType,
          (event) => {
            queue.current.push(event)
            drain()
          },
          current.signal
        )
        queue.current.push({ type: 'end' })
        drain()
      } catch (err) {
        if (err.name === 'AbortError') return
        stop()
        dispatch({ type: 'fail', message: err.message })
      }
    },
    [drain, stop, state.type]
  )

  const openExample = useCallback(
    (example) => {
      stop()
      clearSaved()
      dispatch({ type: 'example', ...buildExample(example) })
    },
    [stop]
  )

  const edit = useCallback(() => {
    stop()
    clearSaved()
    dispatch({ type: 'edit' })
  }, [stop])

  const select = useCallback((id) => {
    dispatch({ type: 'select', id })
  }, [])

  const setUserValue = useCallback((id, value) => {
    dispatch({ type: 'userValue', id, value })
  }, [])

  const setAsked = useCallback((ids) => {
    dispatch({ type: 'asked', ids })
  }, [])

  const sendClientReply = useCallback(
    async (reply, open, via = 'rules') => {
      const masked = maskText(reply, parseNames(state.names))
      const body =
        via === 'ai'
          ? await sendReplyAi(masked.text, open, state.type)
          : await sendReply(masked.text, open, state.type)
      dispatch({
        type: 'reply',
        via,
        at: new Date().toISOString(),
        text: masked.text,
        changes: body.changes,
        skipped: body.skipped,
      })
      return body
    },
    [state.names, state.type]
  )

  const showReceipt = useCallback(() => {
    dispatch({ type: 'receipt' })
  }, [])

  const backToReview = useCallback(() => {
    dispatch({ type: 'back' })
  }, [])

  const reset = useCallback(() => {
    stop()
    clearSaved()
    dispatch({ type: 'reset' })
  }, [stop])

  return {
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
  }
}