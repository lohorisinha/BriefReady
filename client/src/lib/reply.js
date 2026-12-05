import { apiUrl } from './api'

async function post(path, reply, open, type, signal) {
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reply, open, type }),
    signal,
  })

  let body = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok) {
    throw new Error(typeof body?.error === 'string' ? body.error : 'Something went wrong. Please try again.')
  }

  if (!Array.isArray(body?.changes) || !Array.isArray(body?.skipped)) {
    throw new Error('The server sent an unexpected answer.')
  }

  return body
}

export function sendReply(reply, open, type, signal) {
  return post('/api/reply', reply, open, type, signal)
}

export function sendReplyAi(reply, open, type, signal) {
  return post('/api/reply/ai', reply, open, type, signal)
}