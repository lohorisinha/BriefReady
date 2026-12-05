export function joinUrl(base, path) {
  const clean = typeof base === 'string' ? base.trim().replace(/\/+$/, '') : ''
  return `${clean}${path}`
}

export function apiUrl(path) {
  return joinUrl(import.meta.env.VITE_API_URL, path)
}