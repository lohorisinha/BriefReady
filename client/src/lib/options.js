const LETTERS = 'abcdefgh'
const PATTERN = /^\(?([a-h])(?:\s*[).:-]\s*(.*))?$/i

export function resolveChoice(input, options) {
  const match = PATTERN.exec(input.trim())
  if (!match || options.length === 0) return null

  const letter = match[1].toLowerCase()
  const index = LETTERS.indexOf(letter)

  if (index >= options.length) {
    return { error: `There is no option ${letter}. Options go up to ${LETTERS[options.length - 1]}.` }
  }

  const extra = (match[2] ?? '').trim()
  const option = options[index]
  return { value: extra ? `${option}: ${extra}` : option }
}