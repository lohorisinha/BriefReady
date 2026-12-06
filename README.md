# BriefReady

BriefReady turns a vague client request into a clear brief. You paste a request, and it shows what the client actually said, what is unclear, and what is missing, with the client's own words as proof for every line.

- **Live site:** https://teamasterisk-briefready.vercel.app
- **Team:** Asterisk (solo team)
- **Name:** Lohori Sinha
- **Event:** CodeAstra India 2026 by We Code Coders, Round 2 (The Build)

## The problem

A client sends "Build a modern website quickly" and thinks that is a finished thought. The builder is left with a pile of questions: how many pages, what should it do, who writes the content, what does "quickly" mean. Most people guess and start, and the mismatch shows up at the first demo.

BriefReady makes the gaps visible before work starts. Its one rule: nothing is marked Confirmed unless the client's own words back it up.

## How it works

1. Paste a client request, a chat thread, or a message mixing English with Hindi or Bengali. Choose Website, App or Design.
2. Optionally list names to hide. Phone numbers, emails and listed names are masked in the browser before anything is sent.
3. The brief fills in line by line on screen. Each line is marked Confirmed, Unclear or Missing, with a text label as well as a symbol.
4. Every Confirmed or Unclear line shows the client's exact words. Click a line to highlight those words in the original message.
5. Code, not the AI, checks that each quote really exists in the pasted text. If it does not, the line is dropped and shown as Missing, marked To be confirmed.
6. Edit any line. Your own edits are tagged "added by you" so your assumptions never pass as the client's words.
7. Copy the brief as plain text, or copy a short list of prioritised questions with answer options to send to the client.
8. Paste the client's reply (for example "1b, 2a, 3 Friday") and the matching lines update, with a change log.

## What is built in Round 2

- Paste or type input, including chat threads and Hinglish
- Live brief with Confirmed, Unclear and Missing marks
- Quote on every line, with click-to-trace highlighting in the original text
- Quote check done in plain code (exact match, plus near match for small typos)
- Vague-word flags in English, Hindi and Bengali (for example "modern", "ASAP", "jaldi")
- Website, App and Design templates, 12 decisions each
- Editable brief, with "added by you" tags and a restore option
- Deliverables checklist, split into Agreed with the client and To be confirmed
- Copy brief button (plain text, only client-backed lines listed as agreed)
- Prioritised client questions with answer options and a copy button
- Reply chat: paste the client's answers, read by simple rules or by AI, with every AI quote checked by code, and a change log
- Possible readings: for each vague word, a few things the client might mean with a rough effort level. Shown beside the brief only, never part of it
- Scope Lock: a one-page agreed scope built from Confirmed lines
- Receipt: a printable page you can save as PDF
- Pre-checked example briefs that need no AI, so the product can always be demonstrated
- Limited rules-only mode if the AI service is unavailable
- Brief saved in the browser so a refresh does not lose it
- A "How to read this screen" guide on the review page, open on a first visit and reopenable any time
- Q tags on brief rows that match the numbers in the questions list, so "3b" in a reply points at one line
- Wake-up handling: the app pings the server when it loads, and shows a notice if analysis is slow

## Planned for Round 3

- Scope Lock change-request check: suggests whether a new client message sits inside the agreed scope or is a change request, tied to the agreed lines. The user confirms the verdict
- Request-aware Possible readings, replacing the fixed list
- Video and Writing templates, more Hinglish and Bengali phrases, tested on real messages
- Reliability fixes, an accessibility pass and a labelled English gloss for Hinglish quotes

## Tech and how it is built

| Part | What is used |
| --- | --- |
| Client | React with Vite, Tailwind CSS, Framer Motion, plain JavaScript |
| Server | Node.js with Express |
| AI model | `openai/gpt-oss-120b` through the Groq API |
| Output checking | Zod rejects any AI reply that is not in the expected shape. One retry, then rules-only mode |
| Quote checking | Plain JavaScript, with `fastest-levenshtein` for near matches |
| Live updates | Server-sent events stream each verified line to the screen |
| Templates | One JSON file per project type in `server/templates` |
| Storage | Browser localStorage only. Nothing is stored on the server |
| Tests | Vitest |
| Security | Helmet, CORS allow-list, rate limits, 20 kb request limit, API key kept on the server |

The AI only suggests items. Plain code decides what counts as true: it looks for each quote in the original text, downgrades lines that contain vague words, and fills in Missing items from the template.

The client reads its API address from `VITE_API_URL`. If it is empty, requests go to the same origin, and in development Vite forwards `/api` to the local server.

## Architecture

How one analysis runs. The AI only suggests items. Plain code checks every quote before a line can be marked Confirmed or Unclear.

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API (Express)
  participant G as Groq
  participant Q as Quote check (code)

  B->>B: Mask emails, phones and listed names
  B->>A: POST /api/analyse with masked text and project type
  A->>A: Check length, load the project template
  A->>G: Ask for items, each with a quote
  G-->>A: Items as JSON
  A->>A: Zod shape check, one retry
  alt Groq unavailable or bad shape twice
    A-->>B: Notice, then Missing lines and vague-word flags only
  else Shape is valid
    loop Each decision in priority order
      A->>Q: Find the quote in the original text
      alt Quote found
        Q-->>A: Where it sits in the text
        A-->>B: Line marked Confirmed or Unclear, with the quote
      else Quote not found
        A-->>B: Line marked Missing, unverified suggestion dropped
      end
    end
    A-->>B: Vague-word flags
  end
  A-->>B: Done, with the settled count
```

Where things live. Only the masked text leaves the browser, and the only outside service is Groq.

```mermaid
flowchart LR
  subgraph Browser["User's browser, app served by Vercel"]
    UI["React app"]
    LS[("localStorage: brief, replies, receipt")]
  end
  UI --> LS
  UI -->|"masked text"| API["Express API"]
  API -->|"masked text"| G["Groq API"]
  API --- T["Templates, one JSON file per type"]
```

Client replies follow the same pattern. The reply is masked, read by rules or by Groq, and every quote is checked against the reply text before a line changes.

## Run it locally

You need Node.js 20 or newer and a free Groq API key.

Server:

```
cd server
npm install
cp .env.example .env
```

Open `.env` and set `GROQ_API_KEY`. Then:

```
npm run dev
```

The server runs on port 3001.

Client, in a second terminal:

```
cd client
npm install
npm run dev
```

Open http://localhost:5173.

Tests:

```
cd server && npm test
cd client && npm test
```

Server settings (`server/.env`): `PORT`, `GROQ_API_KEY`, `GROQ_MODEL`, `CORS_ORIGINS`, `TRUST_PROXY`.
Client setting (`client/.env`, optional): `VITE_API_URL`.

## Deploy

Server (Render web service, root directory `server`, start command `npm start`):

- `GROQ_API_KEY`: your Groq key
- `GROQ_MODEL`: optional, defaults to `openai/gpt-oss-120b`
- `CORS_ORIGINS`: the client address, for example `https://teamasterisk-briefready.vercel.app`
- `TRUST_PROXY`: `1`, so rate limits count each visitor and not the host's proxy

Client (Vercel, root directory `client`):

- `VITE_API_URL`: the server address, for example `https://your-api.onrender.com`. It is read at build time, so redeploy after changing it.

`/api/health` returns `{ "ok": true }` and is what the client calls to wake the server.

## Changes from the Round 1 plan

- The model is `openai/gpt-oss-120b` on Groq, not a Llama model as first planned.
- The change log is a small custom log kept in the browser, not the `jsdiff` library.
- The deliverables checklist and Copy brief are built from the same list of lines, so they always match.

## Privacy and responsible use

- Analyse sends the masked text to Groq. Groq's own data terms apply. Do not paste confidential material.
- Masking covers emails, phone numbers and names you list. It is not perfect.
- Pasted text is treated as data, never as instructions to the AI.
- Nothing is stored on the server. The brief, replies and receipt stay in your browser.
- Pre-checked examples make no AI call.
- Every mark has a text label, not colour alone, and the live animation switches off when the device is set to reduce motion.

## Tools and AI disclosure

- **AI model in the product:** Groq API, model `openai/gpt-oss-120b`. It reads requests and client replies. Code checks everything it returns.
- **AI assistance in building:** Claude (Anthropic) was used for research, documentation and coding help. The idea, design decisions, product rules and review are by Lohori Sinha.
- **Libraries:** React, Vite, Tailwind CSS, Framer Motion, Express, Helmet, CORS, express-rate-limit, dotenv, Zod, fastest-levenshtein, Vitest.
- **Boilerplate:** the client was started from the Vite React starter template.
- **Fonts:** Instrument Serif, JetBrains Mono and Work Sans from Google Fonts.
- **Data:** no datasets and no scraping. The only data is the pasted request and the hand-written templates in `server/templates`.
- **Hosting:** the client is deployed on Vercel and the API on Render's free tier. The API sleeps after 15 idle minutes, so the first request after a quiet spell can take about a minute.

## Contribution

Asterisk is a one-person team. Lohori Sinha built the AI pipeline, the verification layer, the client, the tests and the documentation.

## Project layout

```
client/    React app (screens, review, checklist, receipt, Scope Lock)
server/    Express API (analysis, quote check, reply handling, templates, tests)
server/templates/    One JSON file per project type
```