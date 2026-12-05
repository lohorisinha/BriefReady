import { useEffect, useState } from 'react'
import { apiUrl } from './api'

export function useTemplate(type) {
  const [decisions, setDecisions] = useState([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    fetch(apiUrl(`/api/template/${type}`), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('template')
        return response.json()
      })
      .then((body) => {
        const list = body.decisions ?? body.template?.decisions ?? []
        setDecisions(list)
        setFailed(list.length === 0)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setFailed(true)
      })

    return () => controller.abort()
  }, [type])

  return { decisions, failed }
}