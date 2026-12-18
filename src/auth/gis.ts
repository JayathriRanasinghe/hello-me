/**
 * Minimal typings and a loader for Google Identity Services (GIS), loaded at
 * runtime from accounts.google.com so the app needs no Google npm package.
 */

export interface TokenResponse {
  access_token?: string
  /** Seconds until the token expires. */
  expires_in?: number | string
  scope?: string
  error?: string
  error_description?: string
}

export interface TokenClientError {
  type?: string
  message?: string
}

export interface OverridableTokenClientConfig {
  prompt?: string
  login_hint?: string
  scope?: string
}

export interface TokenClient {
  callback: (response: TokenResponse) => void
  error_callback?: (error: TokenClientError) => void
  requestAccessToken: (overrides?: OverridableTokenClientConfig) => void
}

export interface TokenClientConfig {
  client_id: string
  scope: string
  callback: (response: TokenResponse) => void
  error_callback?: (error: TokenClientError) => void
  prompt?: string
  login_hint?: string
}

export interface GoogleOAuth2 {
  initTokenClient: (config: TokenClientConfig) => TokenClient
  revoke: (accessToken: string, done?: () => void) => void
  hasGrantedAllScopes?: (response: TokenResponse, ...scopes: string[]) => boolean
}

interface GoogleGlobal {
  accounts?: { oauth2?: GoogleOAuth2 }
}

const GIS_SRC = 'https://accounts.google.com/gsi/client'

let loading: Promise<GoogleOAuth2> | null = null

function current(): GoogleOAuth2 | undefined {
  return (globalThis as { google?: GoogleGlobal }).google?.accounts?.oauth2
}

/** Loads the GIS script once and resolves with google.accounts.oauth2. */
export function loadGis(): Promise<GoogleOAuth2> {
  const ready = current()
  if (ready) return Promise.resolve(ready)
  if (loading) return loading
  loading = new Promise<GoogleOAuth2>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.defer = true
    script.onload = () => {
      const api = current()
      if (api) resolve(api)
      else reject(new Error('Google sign-in loaded but is unavailable'))
    }
    script.onerror = () => reject(new Error('Could not load Google sign-in'))
    document.head.appendChild(script)
  }).catch((err: unknown) => {
    loading = null
    throw err
  })
  return loading
}
