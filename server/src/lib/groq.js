import { buildMessages, buildReplyMessages } from './prompt.js'

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_MODEL = 'openai/gpt-oss-120b'
const TIMEOUT_MS = 30000

async function readErrorMessage(response) {
  try {
    const body = await response.json()
    const message = body?.error?.message
    return typeof message === 'string' ? message.slice(0, 200) : ''
  } catch {
    return ''
  }
}

async function callGroq(messages) {
  const key = process.env.GROQ_API_KEY
  if (!key) throw new Error('GROQ_API_KEY is not set')

  const model = (process.env.GROQ_MODEL || DEFAULT_MODEL).trim()

  const payload = {
    model,
    messages,
    temperature: 0,
    max_completion_tokens: 4000,
    response_format: { type: 'json_object' },
  }

  if (model.startsWith('openai/gpt-oss')) {
    payload.reasoning_effort = 'low'
  }

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key.trim()}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  if (!response.ok) {
    const detail = await readErrorMessage(response)
    throw new Error(`Groq responded with status ${response.status} for model "${model}". ${detail}`)
  }

  const data = await response.json()
  const content = data?.choices?.[0]?.message?.content

  if (typeof content !== 'string' || content.trim() === '') {
    throw new Error(`Groq returned empty content for model "${model}"`)
  }

  return JSON.parse(content)
}

export async function extractWithGroq(text, template) {
  return callGroq(buildMessages(text, template))
}

export async function interpretWithGroq(reply, decisions) {
  return callGroq(buildReplyMessages(reply, decisions))
}