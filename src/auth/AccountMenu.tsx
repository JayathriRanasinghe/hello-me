/**
 * Header control on the dark desk: "Sign in with Google" when signed out, an
 * avatar button with a small account menu when signed in.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { syncNow, useSyncStore } from '@/sync/syncStore'
import { useAuthStore } from './authStore'

const pill =
  'inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-sans text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-text'

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M21.6 12.23c0-.7-.06-1.37-.18-2.02H12v3.82h5.39a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.9-1.74 2.98-4.3 2.98-7.32ZM12 22c2.7 0 4.96-.9 6.62-2.43l-3.23-2.5c-.9.6-2.04.95-3.39.95-2.6 0-4.81-1.76-5.6-4.12H3.07v2.58A10 10 0 0 0 12 22Zm-5.6-8.1a6 6 0 0 1 0-3.8V7.52H3.07a10 10 0 0 0 0 8.96l3.33-2.58ZM12 5.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.52l3.33 2.58C7.19 7.74 9.4 5.98 12 5.98Z"
      />
    </svg>
  )
}

function syncLine(status: string, lastSyncAt: string | null, message: string | null): string {
  switch (status) {
    case 'syncing':
      return 'Syncing…'
    case 'offline':
      return 'Offline — saved on this device'
    case 'error':
      return message ?? "Couldn't sync — will retry"
    case 'synced':
      return lastSyncAt
        ? `Synced ${new Date(lastSyncAt).toLocaleTimeString(undefined, { timeStyle: 'short' })}`
        : 'Saved to your Google Drive'
    default:
      return 'Saved on this device'
  }
}

export function AccountMenu() {
  const status = useAuthStore((s) => s.status)
  const user = useAuthStore((s) => s.user)
  const error = useAuthStore((s) => s.error)
  const signIn = useAuthStore((s) => s.signIn)
  const signOut = useAuthStore((s) => s.signOut)
  const syncStatus = useSyncStore((s) => s.status)
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt)
  const syncMessage = useSyncStore((s) => s.message)

  const [open, setOpen] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    useAuthStore.getState().init()
  }, [])

  // The menu only exists while signed in; signing out (from any tab) closes it.
  const menuOpen = open && status === 'signedIn'

  useEffect(() => {
    if (!menuOpen) return
    panelRef.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [menuOpen])

  if (status === 'unconfigured') {
    return (
      <span
        className="font-sans text-sm text-desk-muted"
        title="Google Drive sync is not set up for this copy of Hello, Me. Set VITE_GOOGLE_CLIENT_ID (see docs/GOOGLE-SETUP.md). Your journal is saved on this device."
      >
        Sync not set up
      </span>
    )
  }

  if (status !== 'signedIn' || !user) {
    const busy = status === 'signingIn'
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={signIn}
          disabled={busy}
          aria-busy={busy}
          className={`${pill} bg-sage text-forest hover:bg-cream disabled:cursor-wait disabled:opacity-80`}
        >
          <GoogleMark />
          {busy ? 'Signing in…' : 'Sign in with Google'}
        </button>
        {error && (
          <p role="alert" className="max-w-64 text-right font-sans text-xs text-desk-text">
            {error}
          </p>
        )}
      </div>
    )
  }

  const display = user.name || user.email
  const initial = (display.trim()[0] ?? '?').toUpperCase()

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={menuOpen}
        aria-controls={panelId}
        aria-label={`Account: ${display}`}
        onClick={() => setOpen(!menuOpen)}
        className="grid size-11 place-items-center overflow-hidden rounded-full bg-sage font-sans text-base font-semibold text-forest ring-2 ring-desk-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-text"
      >
        {user.picture && !imageFailed ? (
          <img
            src={user.picture}
            alt=""
            referrerPolicy="no-referrer"
            className="size-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span aria-hidden="true">{initial}</span>
        )}
      </button>

      {menuOpen && (
        <div
          ref={panelRef}
          id={panelId}
          role="group"
          aria-label="Account"
          className="absolute right-0 z-50 mt-2 w-64 rounded-xl bg-paper p-3 font-sans text-ink shadow-xl ring-1 ring-paper-edge-2"
        >
          <div className="px-1 pb-2">
            {user.name && <p className="truncate text-sm font-semibold">{user.name}</p>}
            <p className="truncate text-sm text-muted">{user.email}</p>
            <p className="mt-1 text-xs text-muted" aria-live="polite">
              {syncLine(syncStatus, lastSyncAt, syncMessage)}
            </p>
          </div>
          <div className="flex flex-col gap-1 border-t border-rule pt-2">
            <button
              type="button"
              onClick={() => void syncNow()}
              className="min-h-11 rounded-lg px-3 text-left text-sm hover:bg-chip focus-visible:outline-2 focus-visible:outline-forest"
            >
              Sync now
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                signOut()
                // The avatar button is gone after sign-out; the sign-in pill takes focus naturally on next tab.
              }}
              className="min-h-11 rounded-lg px-3 text-left text-sm hover:bg-chip focus-visible:outline-2 focus-visible:outline-forest"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
