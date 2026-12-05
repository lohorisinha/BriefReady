export const PROJECT_TYPES = [
  { id: 'website', label: 'Website' },
  { id: 'app', label: 'App' },
  { id: 'design', label: 'Design' },
]

export function normaliseType(value) {
  return PROJECT_TYPES.some((item) => item.id === value) ? value : 'website'
}

export function typeLabel(value) {
  return PROJECT_TYPES.find((item) => item.id === value)?.label ?? 'Website'
}