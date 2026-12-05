import { apiUrl } from './api'

export async function streamAnalysis(text, type, onEvent, signal) {
  const response = await fetch(apiUrl('/api/analyse'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, type }),
    signal,
  })

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.'
    try {
      const body = await response.json()
      if (typeof body?.error === 'string') message = body.error
    } catch {
      message = 'Something went wrong. Please try again.'
    }
    throw new Error(message)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  for (;;) {
    const { value, done } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop()

    for (const part of parts) {
      const line = part.split('\n').find((l) => l.startsWith('data: '))
      if (!line) continue

      let event
      try {
        event = JSON.parse(line.slice(6))
      } catch {
        continue
      }
      onEvent(event)
    }
  }
}