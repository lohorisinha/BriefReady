import { normaliseType } from './types'

const KEY = 'briefready:v1'
const STATUSES = ['confirmed', 'unclear', 'missing']

function validRow(row) {
  return row && typeof row.id === 'string' && typeof row.label === 'string' && STATUSES.includes(row.status)
}

function validLog(entry) {
  return (
    entry &&
    ['at', 'id', 'label', 'from', 'to', 'value', 'quote'].every((field) => typeof entry[field] === 'string') &&
    (entry.via === undefined || typeof entry.via === 'string')
  )
}

function validReply(entry) {
  return (
    entry &&
    typeof entry.at === 'string' &&
    typeof entry.text === 'string' &&
    (entry.via === undefined || typeof entry.via === 'string')
  )
}

function normaliseVia(item) {
  return { ...item, via: item.via === 'ai' ? 'ai' : 'rules' }
}

export function loadSaved() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null

    const data = JSON.parse(raw)
    if (typeof data?.text !== 'string') return null
    if (!Array.isArray(data.rows) || data.rows.length === 0 || !data.rows.every(validRow)) return null

    return {
      text: data.text,
      type: normaliseType(data.type),
      rows: data.rows,
      vague: Array.isArray(data.vague) ? data.vague : [],
      notice: typeof data.notice === 'string' ? data.notice : null,
      mode: typeof data.mode === 'string' ? data.mode : null,
      masked: typeof data.masked === 'string' ? data.masked : null,
      asked: Array.isArray(data.asked) ? data.asked.filter((id) => typeof id === 'string') : [],
      log: Array.isArray(data.log) ? data.log.filter(validLog).map(normaliseVia) : [],
      replies: Array.isArray(data.replies) ? data.replies.filter(validReply).map(normaliseVia) : [],
    }
  } catch {
    return null
  }
}

export function saveBrief(snapshot) {
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot))
  } catch {
    return
  }
}

export function clearSaved() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    return
  }
}