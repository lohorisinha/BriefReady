function priorityOf(id, index, decisions) {
  const found = (decisions ?? []).find((item) => item.id === id)
  return found && typeof found.priority === 'number' ? found.priority : 1000 + index
}

function byPriority(decisions) {
  return (a, b) => priorityOf(a.id, a.index, decisions) - priorityOf(b.id, b.index, decisions)
}

function agreedItem(row) {
  const fromReply = Boolean(row.replyQuote)
  const aiRead = fromReply && row.via === 'ai'

  return {
    id: row.id,
    label: row.label,
    value: aiRead ? row.replyQuote : row.value,
    quote: aiRead ? null : row.quote ?? row.replyQuote ?? null,
    source: fromReply ? 'client reply' : 'original request',
    aiRead,
  }
}

function openItem(row) {
  return {
    id: row.id,
    label: row.label,
    status: row.userValue ? 'user' : row.status,
    userValue: row.userValue || '',
    note: row.userValue ? null : row.note ?? null,
    quote: row.userValue ? null : row.quote ?? null,
  }
}

export function buildChecklist(rows, decisions) {
  const settled = (rows ?? []).filter((row) => row.status !== 'checking')
  const indexed = settled.map((row, index) => ({ row, id: row.id, index }))
  const ordered = [...indexed].sort(byPriority(decisions)).map((item) => item.row)

  return {
    agreed: ordered.filter((row) => row.status === 'confirmed' && !row.userValue).map(agreedItem),
    open: ordered.filter((row) => row.status !== 'confirmed' || row.userValue).map(openItem),
  }
}