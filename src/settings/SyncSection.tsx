import { useEffect, useState } from 'react'
import { GoogleMark, useAuthStore } from '@/auth'
import { syncLine, syncNow, useSyncStore } from '@/sync'

const button =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-wait disabled:opacity-70'

/** Settings → Account & sync: Google sign-in, sync status, Sync now, sign out. */
export function SyncSection() {
  const status = useAuthStore((s) => s.status)
  const user = useAuthStore((s) => s.user)
  const error = useAuthStore((s) => s.error)
  const signIn = useAuthStore((s) => s.signIn)
  const signOut = useAuthStore((s) => s.signOut)
  const syncStatus = useSyncStore((s) => s.status)
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt)
  const syncMessage = useSyncStore((s) => s.message)
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    useAuthStore.getState().init()
  }, [])

  let body
  if (status === 'unconfigured') {
    body = (
      <p className="text-sm text-muted">
        Google Drive sync isn't switched on for this copy of Hello, Me yet. Your journal is saved on this
        device.
      </p>
    )
  } else if (status !== 'signedIn' || !user) {
    const busy = status === 'signingIn'
    body = (
      <>
        <p className="text-sm text-muted">
          Sign in to keep a private copy in your own Google Drive and use your journal on all your devices.
          Hello, Me can only see its own hidden folder there, nothing else.
        </p>
        <button
          type="button"
          onClick={signIn}
          disabled={busy}
          aria-busy={busy}
          className={`${button} mt-3 bg-button text-button-text hover:brightness-125`}
        >
          <GoogleMark />
          {busy ? 'Signing in…' : 'Sign in with Google'}
        </button>
        {error && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {error}
          </p>
        )}
      </>
    )
  } else {
    const display = user.name || user.email
    const initial = (display.trim()[0] ?? '?').toUpperCase()
    const busy = syncStatus === 'syncing'
    body = (
      <>
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-sage font-semibold text-forest">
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
          </span>
          <div className="min-w-0">
            {user.name && <p className="truncate text-sm font-semibold">{user.name}</p>}
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
        </div>
        <p
          aria-live="polite"
          className={`mt-3 text-sm ${syncStatus === 'error' ? 'text-danger' : 'text-muted'}`}
        >
          {syncLine(syncStatus, lastSyncAt, syncMessage)}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void syncNow()}
            disabled={busy}
            className={`${button} bg-button text-button-text hover:brightness-125`}
          >
            {busy ? 'Syncing…' : 'Sync now'}
          </button>
          <button
            type="button"
            onClick={signOut}
            className={`${button} border border-line-strong bg-transparent text-ink hover:bg-chip`}
          >
            Sign out
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          Signing out keeps everything on this device and in your Drive.
        </p>
      </>
    )
  }

  return (
    <section aria-labelledby="sync-heading" className="mt-6">
      <h3 id="sync-heading" className="mb-2 text-xs font-semibold tracking-[.12em] text-label uppercase">
        Account &amp; sync
      </h3>
      {body}
    </section>
  )
}
