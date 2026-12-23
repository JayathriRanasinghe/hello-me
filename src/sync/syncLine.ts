import type { SyncStatusKind } from './syncStore'

/** One short line about where the journal is saved, for the account menu and Settings. */
export function syncLine(status: SyncStatusKind, lastSyncAt: string | null, message: string | null): string {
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
