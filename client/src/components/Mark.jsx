import { motion } from 'framer-motion'

const MARKS = {
  confirmed: { symbol: '✓', label: 'CONFIRMED' },
  unclear:   { symbol: '∗', label: 'UNCLEAR' },
  missing:   { symbol: '–', label: 'MISSING' },
  checking:  { symbol: '…', label: 'CHECKING' },
  user:      { symbol: '+', label: 'ADDED BY YOU' },
}

export default function Mark({ status = 'missing' }) {
  const m = MARKS[status]
  return (
    <motion.span
      key={status}
      initial={{ scale: 1.25, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      className={`mark mark--${status}`}
    >
      <span aria-hidden="true">{m.symbol}</span>
      <span>[ {m.label} ]</span>
    </motion.span>
  )
}