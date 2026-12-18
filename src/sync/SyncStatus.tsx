/** Small status line for use on paper (dark text), e.g. "Saved to your Google Drive". */
import type { ReactNode } from 'react'
import { useSyncStore, type SyncStatusKind } from './syncStore'

const svgProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const

const icons: Record<SyncStatusKind, ReactNode> = {
  'local-only': (
    <svg {...svgProps}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  ),
  syncing: (
    <svg {...svgProps} className="motion-safe:animate-spin">
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  ),
  synced: (
    <svg {...svgProps}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ),
  offline: (
    <svg {...svgProps}>
      <path d="M2 2l20 20" />
      <path d="M5.8 8.3A6 6 0 0 0 6 20h11.5M20.7 17.3A4.5 4.5 0 0 0 17.5 10h-1A7 7 0 0 0 9.9 5.3" />
    </svg>
  ),
  error: (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5h.01" />
    </svg>
  ),
}

const labels: Record<SyncStatusKind, string> = {
  'local-only': 'Saved on this device',
  syncing: 'Syncing…',
  synced: 'Saved to your Google Drive',
  offline: 'Offline — saved on this device',
  error: "Couldn't sync — will retry",
}

const tones: Record<SyncStatusKind, string> = {
  'local-only': 'text-muted',
  syncing: 'text-muted',
  synced: 'text-forest',
  offline: 'text-muted',
  error: 'text-gratitude',
}

function formatTime(iso: string | null): string | undefined {
  if (!iso) return undefined
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return undefined
  return `Last synced ${d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`
}

export function SyncStatus({ className = '' }: { className?: string }) {
  const status = useSyncStore((s) => s.status)
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt)
  const message = useSyncStore((s) => s.message)
  const title =
    status === 'error' ? (message ?? undefined) : status === 'synced' ? formatTime(lastSyncAt) : undefined

  return (
    <div
      role="status"
      aria-live="polite"
      title={title}
      className={`flex items-center gap-1.5 font-sans text-sm ${tones[status]} ${className}`}
    >
      {icons[status]}
      <span>{labels[status]}</span>
    </div>
  )
}
