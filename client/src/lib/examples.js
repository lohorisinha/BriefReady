const DECISIONS = [
  ['purpose_audience', 'Purpose and audience'],
  ['pages', 'Pages'],
  ['features', 'Features'],
  ['budget', 'Budget'],
  ['deadline', 'Deadline'],
  ['content_owner', 'Who writes the content'],
  ['platform', 'Platform'],
  ['design_references', 'Design references'],
  ['done_definition', 'What done looks like'],
  ['revisions', 'Revisions'],
  ['hosting_domain', 'Hosting and domain'],
  ['approver', 'Who approves'],
]

export const EXAMPLES = [
  {
    id: 'hinglish',
    title: 'Hinglish, vague',
    tests: 'Mixed Hindi and English, vague words like jaldi and modern.',
    text: 'bhai ek simple site bana do, jaldi chahiye. 4 pages honge, content hum denge. Modern look chahiye, budget baad me batata hu.',
    vague: ['simple', 'jaldi', 'Modern'],
    lines: {
      pages: { status: 'confirmed', value: '4 pages', quote: '4 pages honge' },
      content_owner: { status: 'confirmed', value: 'Client provides the content', quote: 'content hum denge' },
      deadline: { status: 'unclear', value: 'Urgent, no date', quote: 'jaldi chahiye', note: 'No date given.' },
      budget: { status: 'unclear', value: 'To be told later', quote: 'budget baad me batata hu', note: 'No amount given.' },
      design_references: {
        status: 'unclear',
        value: 'Modern look',
        quote: 'Modern look chahiye',
        note: 'No sites named. Modern is subjective.',
      },
    },
  },
  {
    id: 'clear',
    title: 'Clear brief',
    tests: 'A well-written request. Most lines confirmed, a few gaps left.',
    text: 'We need a 5-page website for our dental clinic: Home, Services, Team, Contact and Booking. Patients should be able to book appointments online. Budget is 60,000 INR. We need it live by 15 January. We will provide all text and photos. I am the only one who approves. We already have a domain and hosting.',
    vague: [],
    lines: {
      purpose_audience: {
        status: 'unclear',
        value: 'Dental clinic website',
        quote: '5-page website for our dental clinic',
        note: 'Purpose is clear, audience is not stated.',
      },
      pages: {
        status: 'confirmed',
        value: '5 pages: Home, Services, Team, Contact, Booking',
        quote: 'Home, Services, Team, Contact and Booking',
      },
      features: {
        status: 'confirmed',
        value: 'Online appointment booking',
        quote: 'Patients should be able to book appointments online',
      },
      budget: { status: 'confirmed', value: '60,000 INR', quote: 'Budget is 60,000 INR' },
      deadline: { status: 'confirmed', value: 'Live by 15 January', quote: 'live by 15 January' },
      content_owner: {
        status: 'confirmed',
        value: 'Client provides all text and photos',
        quote: 'We will provide all text and photos',
      },
      hosting_domain: {
        status: 'confirmed',
        value: 'Domain and hosting already in place',
        quote: 'We already have a domain and hosting',
      },
      approver: { status: 'confirmed', value: 'The requester alone', quote: 'I am the only one who approves' },
    },
  },
  {
    id: 'messy',
    title: 'Messy thread',
    tests: 'A chat with hedging: maybe, around, if possible.',
    text: 'Hi, need a site for my bakery.\nMaybe 3 or 4 pages? Something clean and nice, like those fancy cafe sites.\nBudget is around 20k but can stretch if it looks good.\nLaunch before Diwali if possible. Will send photos later.',
    vague: ['maybe', 'clean', 'nice', 'fancy', 'around'],
    lines: {
      purpose_audience: {
        status: 'confirmed',
        value: 'A site for a bakery',
        quote: 'site for my bakery',
      },
      pages: { status: 'unclear', value: '3 or 4 pages', quote: 'Maybe 3 or 4 pages?', note: 'The client is not sure of the count.' },
      design_references: {
        status: 'unclear',
        value: 'Clean and nice, like fancy cafe sites',
        quote: 'Something clean and nice, like those fancy cafe sites',
        note: 'No specific sites named.',
      },
      budget: {
        status: 'unclear',
        value: 'About 20k, may stretch',
        quote: 'Budget is around 20k but can stretch if it looks good',
        note: 'Approximate, and the limit is flexible.',
      },
      deadline: {
        status: 'unclear',
        value: 'Before Diwali, if possible',
        quote: 'Launch before Diwali if possible',
        note: 'No exact date.',
      },
      content_owner: {
        status: 'unclear',
        value: 'Photos from the client, later',
        quote: 'Will send photos later',
        note: 'Only photos are mentioned, not text or logo.',
      },
    },
  },
  {
    id: 'minimal',
    title: 'One-liner',
    tests: 'Almost nothing stated. Nearly everything stays missing.',
    text: 'Need a website for my startup.',
    vague: [],
    lines: {
      purpose_audience: {
        status: 'unclear',
        value: 'A website for a startup',
        quote: 'website for my startup',
        note: 'No goal or audience given.',
      },
    },
  },
]

function locate(text, quote) {
  const start = text.indexOf(quote)
  return start === -1 ? null : { start, end: start + quote.length }
}

function locateWord(text, word) {
  const start = text.toLowerCase().indexOf(word.toLowerCase())
  if (start === -1) return null
  const end = start + word.length
  return { start, end, word: text.slice(start, end) }
}

export function buildExample(example) {
  const rows = DECISIONS.map(([id, label]) => {
    const base = {
      id,
      label,
      status: 'missing',
      value: '',
      quote: null,
      start: null,
      end: null,
      note: null,
      userValue: '',
    }
    const line = example.lines[id]
    if (!line) return base

    const span = locate(example.text, line.quote)
    if (!span) return base

    return {
      ...base,
      status: line.status,
      value: line.value,
      quote: line.quote,
      start: span.start,
      end: span.end,
      note: line.note ?? null,
    }
  })

  const vague = example.vague.map((word) => locateWord(example.text, word)).filter(Boolean)

  return { text: example.text, rows, vague }
}