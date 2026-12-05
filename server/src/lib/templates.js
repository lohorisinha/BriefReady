import { readFileSync } from 'node:fs'

const ALLOWED = ['website']
const cache = new Map()

export function getTemplate(type) {
  if (!ALLOWED.includes(type)) return null
  if (!cache.has(type)) {
    const url = new URL(`../../templates/${type}.json`, import.meta.url)
    cache.set(type, JSON.parse(readFileSync(url, 'utf8')))
  }
  return cache.get(type)
}