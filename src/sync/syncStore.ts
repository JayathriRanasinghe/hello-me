/**
 * App-wide sync state and the default wiring: the real database, a Drive
 * client fed by the auth store's tokens, and a coalescing runner so two
 * syncs never overlap.
 */
import { create } from 'zustand'
import { db } from '@/data'
import { useAuthStore } from '@/auth/authStore'
import { createDriveClient, DriveError } from './driveClient'
import { coalesce, syncOnce, META_LAST_SYNC_AT, SyncFormatError } from './syncEngine'

export type SyncStatusKind = 'local-only' | 'syncing' | 'synced' | 'offline' | 'error'

export interface SyncState {
  status: SyncStatusKind
  /** ISO time of the last successful sync on this device, if any. */
  lastSyncAt: string | null
  /** Set when status is 'error'. */
  message: string | null
}

export const useSyncStore = create<SyncState>()(() => ({
  status: 'local-only',
  lastSyncAt: null,
  message: null,
}))

const drive = createDriveClient({
  getToken: (options) => useAuthStore.getState().getToken(options),
})

function isOffline(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  return err instanceof DriveError && err.kind === 'network'
}

function describe(err: unknown): string {
  if (err instanceof SyncFormatError) return err.message
  if (err instanceof DriveError) {
    if (err.kind === 'rateLimited' || err.kind === 'server') return 'Google Drive is busy right now.'
    if (err.kind === 'auth' || err.kind === 'notSignedIn')
      return 'Google sign-in expired. Sign in again to sync.'
  }
  return "Couldn't reach Google Drive."
}

const runSync = coalesce(async () => {
  if (useAuthStore.getState().status !== 'signedIn') {
    useSyncStore.setState({ status: 'local-only', message: null })
    return
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    useSyncStore.setState({ status: 'offline', message: null })
    return
  }
  useSyncStore.setState({ status: 'syncing', message: null })
  try {
    const result = await syncOnce({ db, drive })
    // Signed out while syncing: the local data is fine, just stop claiming Drive.
    if (useAuthStore.getState().status !== 'signedIn') {
      useSyncStore.setState({ status: 'local-only', message: null })
      return
    }
    useSyncStore.setState({ status: 'synced', lastSyncAt: result.lastSyncAt, message: null })
  } catch (err) {
    if (useAuthStore.getState().status !== 'signedIn') {
      useSyncStore.setState({ status: 'local-only', message: null })
    } else if (isOffline(err)) {
      useSyncStore.setState({ status: 'offline', message: null })
    } else {
      console.warn('Sync failed', err)
      useSyncStore.setState({ status: 'error', message: describe(err) })
    }
  }
})

/** Runs a sync now (or once more after the current one). Safe to call any time; a no-op when signed out. */
export function syncNow(): Promise<void> {
  return runSync()
}

/** Loads the last sync time stored on this device so the status line can show it before the first sync. */
export async function loadLastSyncAt(): Promise<void> {
  try {
    const row = await db.meta.get(META_LAST_SYNC_AT)
    if (typeof row?.value === 'string' && !useSyncStore.getState().lastSyncAt) {
      useSyncStore.setState({ lastSyncAt: row.value })
    }
  } catch {
    // Not important enough to surface.
  }
}
