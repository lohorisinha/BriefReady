import { apiUrl } from './api'

export function warmServer() {
  try {
    fetch(apiUrl('/api/health'), { cache: 'no-store' }).catch(() => {})
  } catch {
    return
  }
}