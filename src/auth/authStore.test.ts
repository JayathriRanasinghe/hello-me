import { describe, expect, it, vi } from 'vitest'
import { createAuthStore, LOGIN_HINT_KEY, SIGNED_IN_BEFORE_KEY, type AuthDeps } from './authStore'
import type { GoogleOAuth2, TokenClient, TokenClientConfig, TokenResponse } from './gis'

type Reply = TokenResponse | { errorType: string }

function fakeGis(replies: Reply[]) {
  const requests: Array<{ prompt?: string; login_hint?: string }> = []
  const revoke = vi.fn((_token: string, done?: () => void) => done?.())
  let config: TokenClientConfig | undefined
  const api: GoogleOAuth2 = {
    initTokenClient: (c) => {
      config = c
      const client: TokenClient = {
        callback: c.callback,
        error_callback: c.error_callback,
        requestAccessToken: (overrides) => {
          requests.push(overrides ?? {})
          const reply = replies.shift()
          setTimeout(() => {
            if (!reply) return
            if ('errorType' in reply) config?.error_callback?.({ type: reply.errorType })
            else config?.callback(reply)
          }, 0)
        },
      }
      return client
    },
    revoke,
    hasGrantedAllScopes: (r) => (r.scope ?? '').includes('drive.appdata'),
  }
  return { api, requests, revoke }
}

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata openid email profile'
const token = (t: string, expires = 3600): TokenResponse => ({
  access_token: t,
  expires_in: expires,
  scope: SCOPE,
})

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

function setup(replies: Reply[], opts: { clientId?: string; hint?: boolean } = {}) {
  const gis = fakeGis(replies)
  const storage = memoryStorage()
  if (opts.hint) {
    storage.setItem(SIGNED_IN_BEFORE_KEY, '1')
    storage.setItem(LOGIN_HINT_KEY, 'me@example.com')
  }
  let now = 1_000_000
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify({ name: 'Me', email: 'me@example.com', picture: 'https://p/x.png' })),
  )
  const deps: AuthDeps = {
    clientId: opts.clientId ?? 'client-123',
    loadGis: async () => gis.api,
    fetch: fetchMock as unknown as typeof fetch,
    storage,
    now: () => now,
    isOnline: () => true,
  }
  const store = createAuthStore(deps)
  return { store, gis, storage, fetchMock, advance: (ms: number) => (now += ms) }
}

const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0))
}

describe('auth store', () => {
  it('is unconfigured and inert without a client id', async () => {
    const { store, gis } = setup([], { clientId: '' })
    expect(store.getState().status).toBe('unconfigured')
    store.getState().init()
    store.getState().signIn()
    await settle()
    expect(gis.requests).toHaveLength(0)
    expect(await store.getState().getToken()).toBeNull()
  })

  it('signs in, loads the profile, and stores only a non-secret hint', async () => {
    const { store, storage } = setup([token('t1')])
    expect(store.getState().status).toBe('signedOut')
    store.getState().signIn()
    expect(store.getState().status).toBe('signingIn')
    await settle()
    expect(store.getState().status).toBe('signedIn')
    expect(store.getState().user).toEqual({ name: 'Me', email: 'me@example.com', picture: 'https://p/x.png' })
    expect(await store.getState().getToken()).toBe('t1')
    expect(storage.map.get(SIGNED_IN_BEFORE_KEY)).toBe('1')
    expect(storage.map.get(LOGIN_HINT_KEY)).toBe('me@example.com')
    expect([...storage.map.values()].some((v) => v.includes('t1'))).toBe(false)
  })

  it('tries a silent sign-in on start when this browser signed in before', async () => {
    const { store, gis } = setup([token('t1')], { hint: true })
    expect(store.getState().status).toBe('signingIn')
    store.getState().init()
    await settle()
    expect(gis.requests[0]).toEqual({ prompt: '', login_hint: 'me@example.com' })
    expect(store.getState().status).toBe('signedIn')
  })

  it('falls back to signed out quietly when the silent sign-in fails', async () => {
    const { store } = setup([{ error: 'interaction_required' }], { hint: true })
    store.getState().init()
    await settle()
    expect(store.getState().status).toBe('signedOut')
    expect(store.getState().error).toBeNull()
  })

  it('shows an error when Drive access was not granted', async () => {
    const { store } = setup([{ access_token: 'x', expires_in: 3600, scope: 'openid email' }])
    store.getState().signIn()
    await settle()
    expect(store.getState().status).toBe('signedOut')
    expect(store.getState().error).toMatch(/Google Drive/)
  })

  it('treats a closed popup as a cancel, not an error', async () => {
    const { store } = setup([{ errorType: 'popup_closed' }])
    store.getState().signIn()
    await settle()
    expect(store.getState().status).toBe('signedOut')
    expect(store.getState().error).toBeNull()
  })

  it('refreshes silently a minute before expiry, sharing one request between callers', async () => {
    const { store, gis, advance } = setup([token('t1', 3600), token('t2', 3600)])
    store.getState().signIn()
    await settle()
    advance(3600_000 - 30_000) // 30 s left
    const [a, b, c] = await Promise.all([
      store.getState().getToken(),
      store.getState().getToken(),
      store.getState().getToken(),
    ])
    expect([a, b, c]).toEqual(['t2', 't2', 't2'])
    expect(gis.requests).toHaveLength(2)
    expect(gis.requests[1].prompt).toBe('')
  })

  it('forces a refresh when asked (after a 401)', async () => {
    const { store, gis } = setup([token('t1'), token('t2')])
    store.getState().signIn()
    await settle()
    expect(await store.getState().getToken({ forceRefresh: true })).toBe('t2')
    expect(gis.requests).toHaveLength(2)
  })

  it('signs out when a silent refresh fails', async () => {
    const { store, advance } = setup([token('t1', 60), { error: 'interaction_required' }])
    store.getState().signIn()
    await settle()
    advance(30_000)
    expect(await store.getState().getToken()).toBeNull()
    expect(store.getState().status).toBe('signedOut')
  })

  it('revokes the token and forgets the hint on sign out', async () => {
    const { store, gis, storage } = setup([token('t1')])
    store.getState().signIn()
    await settle()
    store.getState().signOut()
    expect(gis.revoke).toHaveBeenCalledWith('t1', expect.any(Function))
    expect(store.getState().status).toBe('signedOut')
    expect(store.getState().user).toBeNull()
    expect(storage.map.size).toBe(0)
    expect(await store.getState().getToken()).toBeNull()
  })
})
