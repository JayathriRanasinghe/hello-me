/**
 * Google sign-in with the GIS token model. The access token lives in memory
 * only; localStorage keeps just a non-secret hint (that this browser signed in
 * before, and the email to use as login_hint) so the next visit can try a
 * silent token request.
 */
import { create } from 'zustand'
import { loadGis, type GoogleOAuth2, type TokenClient, type TokenResponse } from './gis'

export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata'
export const AUTH_SCOPES = `${DRIVE_APPDATA_SCOPE} openid email profile`
export const USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo'

export const SIGNED_IN_BEFORE_KEY = 'hello-me:signedInBefore'
export const LOGIN_HINT_KEY = 'hello-me:loginHint'

/** Refresh this long before the token expires. */
const REFRESH_MARGIN_MS = 60_000
/** A silent request that hears nothing back within this time has failed. */
const SILENT_TIMEOUT_MS = 20_000

export interface AuthUser {
  name: string
  email: string
  picture?: string
}

export interface GetTokenOptions {
  /** Ignore the cached token and ask Google for a new one (e.g. after a 401). */
  forceRefresh?: boolean
}

export interface AuthState {
  status: 'unconfigured' | 'signedOut' | 'signingIn' | 'signedIn'
  user: AuthUser | null
  /** Last sign-in problem worth showing, or null. */
  error: string | null
  signIn: () => void
  signOut: () => void
  /** A valid access token for the Drive API, refreshing it if needed; null when signed out. */
  getToken: (options?: GetTokenOptions) => Promise<string | null>
  /** Loads Google sign-in and tries a silent sign-in if this browser signed in before. Idempotent. */
  init: () => void
}

export interface AuthDeps {
  clientId: string
  loadGis: () => Promise<GoogleOAuth2>
  fetch: typeof fetch
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
  now: () => number
  isOnline: () => boolean
}

class TokenRequestError extends Error {
  readonly code: string
  constructor(code: string, message?: string) {
    super(message ?? code)
    this.name = 'TokenRequestError'
    this.code = code
  }
}

function defaultStorage(): AuthDeps['storage'] {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function defaultAuthDeps(): AuthDeps {
  return {
    clientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '',
    loadGis,
    fetch: (...args) => globalThis.fetch(...args),
    storage: defaultStorage(),
    now: () => Date.now(),
    isOnline: () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false),
  }
}

function friendlyError(err: unknown): string | null {
  const code = err instanceof TokenRequestError ? err.code : ''
  switch (code) {
    case 'popup_closed':
    case 'access_denied':
    case 'superseded':
      return null // the person cancelled; nothing to explain
    case 'popup_failed_to_open':
      return 'The Google sign-in window was blocked. Allow pop-ups for this site and try again.'
    case 'drive_scope_not_granted':
      return 'Hello, Me needs permission to use its own private folder in your Google Drive to sync.'
    default:
      return 'Could not sign in with Google. Please try again.'
  }
}

export function createAuthStore(deps: AuthDeps) {
  const { storage } = deps
  const hasHint = () => storage?.getItem(SIGNED_IN_BEFORE_KEY) === '1'
  const loginHint = () => storage?.getItem(LOGIN_HINT_KEY) || undefined

  let accessToken: string | null = null
  let expiresAt = 0
  let client: TokenClient | null = null
  let api: GoogleOAuth2 | null = null
  let clientReady: Promise<TokenClient> | null = null
  let active: { resolve: (r: TokenResponse) => void; reject: (e: Error) => void } | null = null
  let refreshing: Promise<string | null> | null = null
  let signingIn: Promise<void> | null = null
  let initialised = false

  function ensureClient(): Promise<TokenClient> {
    if (client) return Promise.resolve(client)
    if (!clientReady) {
      clientReady = deps
        .loadGis()
        .then((gis) => {
          api = gis
          client = gis.initTokenClient({
            client_id: deps.clientId,
            scope: AUTH_SCOPES,
            callback: (response) => {
              const pending = active
              active = null
              pending?.resolve(response)
            },
            error_callback: (error) => {
              const pending = active
              active = null
              pending?.reject(new TokenRequestError(error.type ?? 'unknown', error.message))
            },
          })
          return client
        })
        .catch((err: unknown) => {
          clientReady = null
          throw err
        })
    }
    return clientReady
  }

  /** Calls requestAccessToken synchronously when the client is ready (keeps the click's user activation for the popup). */
  function requestWith(tc: TokenClient, prompt: string | undefined, silent: boolean): Promise<TokenResponse> {
    active?.reject(new TokenRequestError('superseded'))
    return new Promise<TokenResponse>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      const entry = {
        resolve: (r: TokenResponse) => {
          clearTimeout(timer)
          resolve(r)
        },
        reject: (e: Error) => {
          clearTimeout(timer)
          reject(e)
        },
      }
      active = entry
      if (silent) {
        timer = setTimeout(() => {
          if (active === entry) active = null
          reject(new TokenRequestError('timeout'))
        }, SILENT_TIMEOUT_MS)
      }
      const overrides: { prompt?: string; login_hint?: string } = {}
      if (prompt !== undefined) overrides.prompt = prompt
      const hint = loginHint()
      if (hint) overrides.login_hint = hint
      try {
        tc.requestAccessToken(overrides)
      } catch (err) {
        if (active === entry) active = null
        entry.reject(err instanceof Error ? err : new Error(String(err)))
      }
    })
  }

  async function requestToken(prompt: string | undefined, silent: boolean): Promise<string> {
    const response = await (client
      ? requestWith(client, prompt, silent)
      : ensureClient().then((tc) => requestWith(tc, prompt, silent)))
    if (response.error || !response.access_token) {
      throw new TokenRequestError(response.error ?? 'no_token', response.error_description)
    }
    if (api?.hasGrantedAllScopes && !api.hasGrantedAllScopes(response, DRIVE_APPDATA_SCOPE)) {
      throw new TokenRequestError('drive_scope_not_granted')
    }
    const seconds = Number(response.expires_in ?? 3600)
    accessToken = response.access_token
    expiresAt = deps.now() + (Number.isFinite(seconds) ? seconds : 3600) * 1000
    return accessToken
  }

  async function fetchUser(token: string): Promise<AuthUser> {
    try {
      const res = await deps.fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error(`userinfo ${res.status}`)
      const info = (await res.json()) as { name?: string; email?: string; picture?: string }
      const user: AuthUser = { name: info.name ?? info.email ?? '', email: info.email ?? '' }
      if (info.picture) user.picture = info.picture
      return user
    } catch {
      const email = loginHint() ?? ''
      return { name: email, email }
    }
  }

  function clearToken() {
    accessToken = null
    expiresAt = 0
  }

  return create<AuthState>()((set, get) => {
    async function completeSignIn(token: string) {
      const user = await fetchUser(token)
      storage?.setItem(SIGNED_IN_BEFORE_KEY, '1')
      if (user.email) storage?.setItem(LOGIN_HINT_KEY, user.email)
      set({ status: 'signedIn', user, error: null })
    }

    function runSignIn(prompt: string | undefined, silent: boolean): Promise<void> {
      set({ status: 'signingIn', error: null })
      const attempt = requestToken(prompt, silent)
        .then(completeSignIn)
        .catch((err: unknown) => {
          // A newer request took over; it will set the final state.
          if (err instanceof TokenRequestError && err.code === 'superseded') return
          clearToken()
          set({ status: 'signedOut', user: null, error: silent ? null : friendlyError(err) })
        })
        .finally(() => {
          if (signingIn === attempt) signingIn = null
        })
      signingIn = attempt
      return attempt
    }

    async function silentRefresh(): Promise<string | null> {
      try {
        return await requestToken('', true)
      } catch {
        // Offline: keep the session, the next attempt may work.
        if (!deps.isOnline()) return null
        clearToken()
        set({ status: 'signedOut', user: null, error: null })
        return null
      }
    }

    return {
      status: deps.clientId ? (hasHint() ? 'signingIn' : 'signedOut') : 'unconfigured',
      user: null,
      error: null,

      init() {
        if (initialised || !deps.clientId) return
        initialised = true
        if (hasHint()) {
          void runSignIn('', true)
        } else {
          // Preload so the first click can open the popup synchronously.
          ensureClient().catch(() => {})
        }
      },

      signIn() {
        if (!deps.clientId) return
        initialised = true
        void runSignIn(undefined, false)
      },

      signOut() {
        if (!deps.clientId) return
        const token = accessToken
        clearToken()
        active?.reject(new TokenRequestError('superseded'))
        active = null
        if (token && api) {
          try {
            api.revoke(token, () => {})
          } catch {
            // Revoking is best effort; the token expires on its own.
          }
        }
        storage?.removeItem(SIGNED_IN_BEFORE_KEY)
        storage?.removeItem(LOGIN_HINT_KEY)
        set({ status: 'signedOut', user: null, error: null })
      },

      async getToken(options) {
        if (!deps.clientId) return null
        if (signingIn) await signingIn
        if (get().status !== 'signedIn') return null
        if (!options?.forceRefresh && accessToken && expiresAt - deps.now() > REFRESH_MARGIN_MS) {
          return accessToken
        }
        if (!refreshing) {
          refreshing = silentRefresh().finally(() => {
            refreshing = null
          })
        }
        return refreshing
      },
    }
  })
}

export const useAuthStore = createAuthStore(defaultAuthDeps())
