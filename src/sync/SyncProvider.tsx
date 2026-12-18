/**
 * Wraps the app and runs background sync while signed in: right after
 * sign-in, when the window regains focus or the network comes back, every
 * 5 minutes, and 5 seconds after the last local edit.
 */
import { useEffect, type ReactNode } from 'react'
import { onLocalChange } from '@/data'
import { useAuthStore } from '@/auth/authStore'
import { loadLastSyncAt, syncNow, useSyncStore } from './syncStore'

export const SYNC_INTERVAL_MS = 5 * 60_000
export const LOCAL_CHANGE_DEBOUNCE_MS = 5_000

export function SyncProvider({ children }: { children: ReactNode }) {
  const signedIn = useAuthStore((s) => s.status === 'signedIn')

  useEffect(() => {
    useAuthStore.getState().init()
    void loadLastSyncAt()
  }, [])

  useEffect(() => {
    if (!signedIn) {
      useSyncStore.setState({ status: 'local-only', message: null })
      return
    }

    const sync = () => void syncNow()
    let debounce: ReturnType<typeof setTimeout> | undefined
    const onVisible = () => {
      if (document.visibilityState === 'visible') sync()
    }
    const onOffline = () => useSyncStore.setState({ status: 'offline', message: null })

    sync()
    window.addEventListener('focus', sync)
    window.addEventListener('online', sync)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisible)
    const interval = setInterval(sync, SYNC_INTERVAL_MS)
    const unsubscribe = onLocalChange(() => {
      clearTimeout(debounce)
      debounce = setTimeout(sync, LOCAL_CHANGE_DEBOUNCE_MS)
    })

    return () => {
      window.removeEventListener('focus', sync)
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(interval)
      clearTimeout(debounce)
      unsubscribe()
    }
  }, [signedIn])

  return <>{children}</>
}
