export function buildQuestions(rows, decisions) {
  const byId = new Map(decisions.map((decision) => [decision.id, decision]))

  return rows
    .filter((row) => row.status !== 'checking' && (row.status !== 'confirmed' || row.userValue))
    .map((row) => ({ row, decision: byId.get(row.id) }))
    .filter((item) => item.decision)
    .sort((a, b) => a.decision.priority - b.decision.priority)
}

export function numberFor(id, index, asked) {
  const at = asked.indexOf(id)
  return at >= 0 ? at + 1 : asked.length + index + 1
}

export function questionNumbers(rows, decisions, asked) {
  const numbers = new Map()
  buildQuestions(rows, decisions).forEach(({ row }, index) => {
    numbers.set(row.id, numberFor(row.id, index, asked))
  })
  return numbers
}