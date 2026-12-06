import { useEffect, useState } from 'react'

const DELAY_MS = 6000

export default function SlowNotice() {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), DELAY_MS)
    return () => clearTimeout(timer)
  }, [])

  if (!slow) return null

  return (
    <p role="status" className="notice mt-4">
      Still checking. If the server was asleep it can take up to a minute to wake, and the model can be slow too.
      Nothing is wrong, the lines fill in as soon as it answers.
    </p>
  )
}