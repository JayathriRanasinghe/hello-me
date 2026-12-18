import { describe, expect, it, vi } from 'vitest'
import { createDriveClient, DriveError, DRIVE_UPLOAD_API } from './driveClient'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

function setup(responses: Array<Response | Error>) {
  const fetchMock = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => {
    const next = responses.shift()
    if (!next) throw new Error('unexpected fetch')
    if (next instanceof Error) throw next
    return next
  })
  vi.stubGlobal('fetch', fetchMock)
  const getToken = vi.fn(async (opts?: { forceRefresh?: boolean }) =>
    opts?.forceRefresh ? 'fresh' : 'stale',
  )
  const sleep = vi.fn(async (_ms: number) => {})
  const client = createDriveClient({ getToken, sleep })
  const auth = (i: number) => new Headers(fetchMock.mock.calls[i][1]?.headers).get('Authorization')
  return { fetchMock, getToken, sleep, client, auth }
}

describe('driveClient', () => {
  it('lists appDataFolder files across pages', async () => {
    const { client, fetchMock } = setup([
      json({ files: [{ id: '1', name: 'a.json', modifiedTime: 't1' }], nextPageToken: 'p2' }),
      json({ files: [{ id: '2', name: 'b.json', modifiedTime: 't2' }] }),
    ])
    const files = await client.listAppDataFiles()
    expect(files.map((f) => f.id)).toEqual(['1', '2'])
    const first = new URL(String(fetchMock.mock.calls[0][0]))
    expect(first.searchParams.get('spaces')).toBe('appDataFolder')
    expect(first.searchParams.get('fields')).toBe('nextPageToken,files(id,name,modifiedTime)')
    expect(new URL(String(fetchMock.mock.calls[1][0])).searchParams.get('pageToken')).toBe('p2')
    vi.unstubAllGlobals()
  })

  it('refreshes the token once on 401 and retries', async () => {
    const { client, getToken, auth } = setup([json({}, 401), json({ version: 1, records: [] })])
    await expect(client.downloadJson('abc')).resolves.toEqual({ version: 1, records: [] })
    expect(getToken).toHaveBeenLastCalledWith({ forceRefresh: true })
    expect(auth(0)).toBe('Bearer stale')
    expect(auth(1)).toBe('Bearer fresh')
    vi.unstubAllGlobals()
  })

  it('gives up after a second 401', async () => {
    const { client } = setup([json({}, 401), json({}, 401)])
    await expect(client.downloadJson('abc')).rejects.toMatchObject({ kind: 'auth', status: 401 })
    vi.unstubAllGlobals()
  })

  it('backs off exponentially on 429 and 5xx, then succeeds', async () => {
    const { client, sleep } = setup([json({}, 429), json({}, 503), json({ ok: true })])
    await expect(client.downloadJson('abc')).resolves.toEqual({ ok: true })
    expect(sleep).toHaveBeenCalledTimes(2)
    const [d1, d2] = sleep.mock.calls.map((c) => c[0])
    expect(d1).toBeGreaterThanOrEqual(500)
    expect(d1).toBeLessThan(600)
    expect(d2).toBeGreaterThanOrEqual(1000)
    expect(d2).toBeLessThan(1100)
    vi.unstubAllGlobals()
  })

  it('stops after 3 retries with a typed error', async () => {
    const { client, sleep, fetchMock } = setup([json({}, 500), json({}, 500), json({}, 500), json({}, 500)])
    const err = await client.downloadJson('abc').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(DriveError)
    expect(err).toMatchObject({ kind: 'server', status: 500 })
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(sleep).toHaveBeenCalledTimes(3)
    vi.unstubAllGlobals()
  })

  it('does not retry other client errors', async () => {
    const { client, fetchMock } = setup([json({}, 404)])
    await expect(client.downloadJson('abc')).rejects.toMatchObject({ kind: 'notFound' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })

  it('wraps network failures', async () => {
    const { client } = setup([new TypeError('Failed to fetch')])
    await expect(client.listAppDataFiles()).rejects.toMatchObject({ kind: 'network', status: 0 })
    vi.unstubAllGlobals()
  })

  it('throws notSignedIn without a token', async () => {
    vi.stubGlobal('fetch', vi.fn())
    const client = createDriveClient({ getToken: async () => null })
    await expect(client.listAppDataFiles()).rejects.toMatchObject({ kind: 'notSignedIn' })
    vi.unstubAllGlobals()
  })

  it('creates files with a multipart body in appDataFolder', async () => {
    const { client, fetchMock } = setup([json({ id: 'new', name: 'vision.json', modifiedTime: 't' })])
    const file = await client.createJson('vision.json', { version: 1, records: [] })
    expect(file.id).toBe('new')
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toContain(`${DRIVE_UPLOAD_API}/files?uploadType=multipart`)
    expect(init?.method).toBe('POST')
    const type = new Headers(init?.headers).get('Content-Type') ?? ''
    const boundary = /boundary=(.+)$/.exec(type)?.[1]
    expect(type.startsWith('multipart/related')).toBe(true)
    expect(boundary).toBeTruthy()
    const parts = String(init?.body)
      .split(`--${boundary}`)
      .map((p) => p.trim())
      .filter((p) => p && p !== '--')
    expect(parts).toHaveLength(2)
    const metadata = JSON.parse(parts[0].split('\r\n\r\n')[1])
    expect(metadata).toMatchObject({ name: 'vision.json', parents: ['appDataFolder'] })
    expect(JSON.parse(parts[1].split('\r\n\r\n')[1])).toEqual({ version: 1, records: [] })
    vi.unstubAllGlobals()
  })

  it('updates file content with uploadType=media PATCH', async () => {
    const { client, fetchMock } = setup([json({ id: 'f1', name: 'x', modifiedTime: 't' })])
    await client.updateJson('f1', { version: 1, records: [1] })
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toContain('/upload/drive/v3/files/f1?uploadType=media')
    expect(init?.method).toBe('PATCH')
    expect(JSON.parse(String(init?.body))).toEqual({ version: 1, records: [1] })
    vi.unstubAllGlobals()
  })
})
