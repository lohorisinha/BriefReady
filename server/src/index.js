import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { getTemplate } from './lib/templates.js'
import { analyse } from './lib/analyse.js'
import { extractWithGroq, interpretWithGroq } from './lib/groq.js'
import { parseReply } from './lib/reply.js'
import { interpretReply } from './lib/replyAi.js'

const app = express()
const PORT = process.env.PORT || 3001
const MAX_CHARS = 5000
const MIN_CHARS = 5
const MAX_REPLY_CHARS = 2000

const ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((item) => item.trim().replace(/\/+$/, ''))
  .filter(Boolean)

if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1)

app.use(helmet())
app.use(cors({ origin: ORIGINS }))
app.use(express.json({ limit: '20kb' }))
app.use('/api', rateLimit({ windowMs: 60_000, limit: 30 }))
app.use('/api/reply/ai', rateLimit({ windowMs: 60_000, limit: 10 }))

function resolveTemplate(type) {
  if (type === undefined) return getTemplate('website')
  return getTemplate(type)
}

function checkReplyBody(body) {
  const reply = typeof body?.reply === 'string' ? body.reply : ''
  const open = Array.isArray(body?.open) ? body.open : []

  if (reply.trim().length === 0) {
    return { error: 'Please paste the client reply first.' }
  }
  if (reply.length > MAX_REPLY_CHARS) {
    return { error: `Please keep the reply under ${MAX_REPLY_CHARS} characters.` }
  }

  const template = resolveTemplate(body?.type)
  if (!template) {
    return { error: 'Unknown project type.' }
  }

  const known = new Set(template.decisions.map((d) => d.id))
  const valid =
    open.length > 0 &&
    open.length <= template.decisions.length &&
    open.every((id) => typeof id === 'string' && known.has(id)) &&
    new Set(open).size === open.length

  if (!valid) {
    return { error: 'The list of open questions is not valid.' }
  }

  return { reply, open, template }
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.get('/api/template/:type', (req, res) => {
  const template = getTemplate(req.params.type)
  if (!template) return res.status(404).json({ error: 'Unknown template' })
  res.json(template)
})

app.post('/api/reply', (req, res) => {
  const checked = checkReplyBody(req.body)
  if (checked.error) return res.status(400).json({ error: checked.error })

  res.json(parseReply(checked.reply, checked.open, checked.template))
})

app.post('/api/reply/ai', async (req, res) => {
  const checked = checkReplyBody(req.body)
  if (checked.error) return res.status(400).json({ error: checked.error })

  try {
    const result = await interpretReply(checked.reply, checked.open, checked.template, interpretWithGroq)
    res.json(result)
  } catch (err) {
    console.error(`Reply AI failed: ${err.message}`)
    res.status(502).json({ error: 'The AI model was unavailable. Nothing was changed.' })
  }
})

app.post('/api/analyse', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''

  if (text.length < MIN_CHARS) {
    return res.status(400).json({ error: 'Please paste a client request first.' })
  }
  if (text.length > MAX_CHARS) {
    return res.status(400).json({ error: `Please keep the request under ${MAX_CHARS} characters.` })
  }

  const template = resolveTemplate(req.body?.type)
  if (!template) {
    return res.status(400).json({ error: 'Unknown project type.' })
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  })

  let closed = false
  res.on('close', () => {
    closed = true
  })

  try {
    for await (const event of analyse(text, template, extractWithGroq)) {
      if (closed) return
      res.write(`data: ${JSON.stringify(event)}\n\n`)
    }
  } catch (err) {
    console.error(`Analyse failed: ${err.message}`)
    if (!closed) {
      res.write(`data: ${JSON.stringify({ type: 'error', message: 'Something went wrong. Please try again.' })}\n\n`)
    }
  } finally {
    res.end()
  }
})

app.listen(PORT, () => {
  console.log(`BriefReady API on port ${PORT}`)
})