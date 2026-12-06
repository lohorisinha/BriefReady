import { afterEach, describe, expect, it, vi } from 'vitest'
import { warmServer } from './warmup'

describe('warmServer', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('pings the health endpoint without caching', () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)

    warmServer()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/health$/)
    expect(fetchMock.mock.calls[0][1]).toEqual({ cache: 'no-store' })
  })

  it('never throws when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    expect(() => warmServer()).not.toThrow()
  })

  it('never throws when fetch itself throws', () => {
    vi.stubGlobal('fetch', () => {
      throw new Error('boom')
    })
    expect(() => warmServer()).not.toThrow()
  })
})