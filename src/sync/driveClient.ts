/**
 * A small typed wrapper over the Drive v3 REST API, limited to the hidden
 * appDataFolder. No Google SDK: plain fetch with a bearer token.
 */

export const DRIVE_API = 'https://www.googleapis.com/drive/v3'
export const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3'

export interface DriveFile {
  id: string
  name: string
  modifiedTime: string
}

export type DriveErrorKind =
  'notSignedIn' | 'auth' | 'notFound' | 'rateLimited' | 'server' | 'network' | 'http'

export class DriveError extends Error {
  readonly kind: DriveErrorKind
  /** HTTP status, or 0 when there was no response. */
  readonly status: number
  constructor(kind: DriveErrorKind, status: number, message: string) {
    super(message)
    this.name = 'DriveError'
    this.kind = kind
    this.status = status
  }
}

export interface DriveClient {
  listAppDataFiles(): Promise<DriveFile[]>
  downloadJson<T = unknown>(fileId: string): Promise<T>
  createJson(name: string, data: unknown): Promise<DriveFile>
  updateJson(fileId: string, data: unknown): Promise<DriveFile>
  deleteFile(fileId: string): Promise<void>
}

export interface DriveClientOptions {
  /** Returns an access token; with forceRefresh, a fresh one (used once after a 401). */
  getToken: (options?: { forceRefresh?: boolean }) => Promise<string | null>
  fetch?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  /** Retries for 429 / 5xx. Default 3. */
  maxRetries?: number
  /** First backoff delay in ms; doubles each retry. Default 500. */
  baseDelayMs?: number
}

const FILE_FIELDS = 'id,name,modifiedTime'

function kindFor(status: number): DriveErrorKind {
  if (status === 401) return 'auth'
  if (status === 404) return 'notFound'
  if (status === 429) return 'rateLimited'
  if (status >= 500) return 'server'
  return 'http'
}

function retryable(status: number): boolean {
  return status === 429 || status >= 500
}

function newBoundary(): string {
  const random = Math.random().toString(36).slice(2)
  return `hello-me-${Date.now().toString(36)}-${random}`
}

/** Builds a multipart/related body: JSON metadata, then the JSON file content. */
export function multipartBody(metadata: unknown, data: unknown, boundary: string): string {
  return [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(data),
    `--${boundary}--`,
    '',
  ].join('\r\n')
}

export function createDriveClient(options: DriveClientOptions): DriveClient {
  const doFetch = options.fetch ?? ((...args: Parameters<typeof fetch>) => globalThis.fetch(...args))
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  const maxRetries = options.maxRetries ?? 3
  const baseDelay = options.baseDelayMs ?? 500

  async function token(forceRefresh: boolean): Promise<string> {
    const t = await options.getToken(forceRefresh ? { forceRefresh: true } : undefined)
    if (!t) throw new DriveError('notSignedIn', 0, 'Not signed in to Google')
    return t
  }

  async function request(url: string, init: RequestInit = {}): Promise<Response> {
    let refreshed = false
    let attempt = 0
    let bearer = await token(false)
    for (;;) {
      const headers = new Headers(init.headers)
      headers.set('Authorization', `Bearer ${bearer}`)
      let res: Response
      try {
        res = await doFetch(url, { ...init, headers })
      } catch (err) {
        throw new DriveError('network', 0, err instanceof Error ? err.message : 'Network error')
      }
      if (res.ok) return res
      if (res.status === 401 && !refreshed) {
        refreshed = true
        bearer = await token(true)
        continue
      }
      if (retryable(res.status) && attempt < maxRetries) {
        const jitter = Math.floor(Math.random() * 100)
        await sleep(baseDelay * 2 ** attempt + jitter)
        attempt++
        continue
      }
      let detail = ''
      try {
        detail = (await res.text()).slice(0, 300)
      } catch {
        // ignore
      }
      throw new DriveError(
        kindFor(res.status),
        res.status,
        `Drive request failed (${res.status})${detail ? `: ${detail}` : ''}`,
      )
    }
  }

  return {
    async listAppDataFiles() {
      const files: DriveFile[] = []
      let pageToken: string | undefined
      do {
        const params = new URLSearchParams({
          spaces: 'appDataFolder',
          fields: `nextPageToken,files(${FILE_FIELDS})`,
          pageSize: '1000',
        })
        if (pageToken) params.set('pageToken', pageToken)
        const res = await request(`${DRIVE_API}/files?${params}`)
        const body = (await res.json()) as { files?: DriveFile[]; nextPageToken?: string }
        files.push(...(body.files ?? []))
        pageToken = body.nextPageToken
      } while (pageToken)
      return files
    },

    async downloadJson<T = unknown>(fileId: string) {
      const res = await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`)
      return (await res.json()) as T
    },

    async createJson(name, data) {
      const boundary = newBoundary()
      const res = await request(`${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=${FILE_FIELDS}`, {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body: multipartBody(
          { name, parents: ['appDataFolder'], mimeType: 'application/json' },
          data,
          boundary,
        ),
      })
      return (await res.json()) as DriveFile
    },

    async updateJson(fileId, data) {
      const res = await request(
        `${DRIVE_UPLOAD_API}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=${FILE_FIELDS}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json; charset=UTF-8' },
          body: JSON.stringify(data),
        },
      )
      return (await res.json()) as DriveFile
    },

    async deleteFile(fileId) {
      await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}`, { method: 'DELETE' })
    },
  }
}
