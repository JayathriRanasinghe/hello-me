import { useState } from 'react'
import { useAuthStore } from '@/auth'
import { useWelcome } from '@/welcome'
import { atRiskOfEviction } from './eviction'
import { useSettingsPanel } from './panelStore'

const DISMISSED_KEY = 'hello-me:storageNoticeDismissed'
/** Ask again a month after "Got it", in case things changed. */
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000

function snoozed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY))
    return Number.isFinite(at) && Date.now() - at < SNOOZE_MS
  } catch {
    return false
  }
}

/**
 * A small card at the top of the screen on iPhone/iPad Safari when the journal isn't backed up to Drive:
 * Safari may delete a website's data after 7 days without a visit unless it's on the Home Screen.
 */
export function StorageNotice() {
  const status = useAuthStore((s) => s.status)
  const showSettings = useSettingsPanel((s) => s.show)
  const [hidden, setHidden] = useState(() => snoozed() || !atRiskOfEviction())
  const welcoming = useWelcome((s) => s.open)

  // One thing at a time: the welcome guide first, then this.
  if (hidden || welcoming || status === 'signedIn' || status === 'signingIn') return null

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()))
    } catch {
      // Storage blocked: hide for this visit only.
    }
    setHidden(true)
  }

  return (
    <div
      role="region"
      aria-label="Keep your journal safe"
      className="book-paper fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-40 mx-auto max-w-[460px] rounded-2xl p-4 font-sans text-ink shadow-[0_10px_30px_rgb(0_0_0/.35)]"
    >
      <p className="font-serif text-lg font-semibold">Keep your journal safe</p>
      <p className="mt-1 text-sm text-muted">
        Safari can delete a website's saved data if you don't open it for 7 days. To keep your journal, tap{' '}
        <strong className="text-ink">Share → Add to Home Screen</strong> and open Hello, Me from there
        {status === 'unconfigured' ? '.' : ', or sign in with Google to keep a copy in your Drive.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {status !== 'unconfigured' && (
          <button
            type="button"
            onClick={() => {
              setHidden(true)
              showSettings()
            }}
            className="min-h-11 cursor-pointer rounded-full bg-button px-5 text-sm font-semibold text-button-text hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Sign in
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          className="min-h-11 cursor-pointer rounded-full border border-line-strong px-5 text-sm font-semibold text-ink hover:bg-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Got it
        </button>
      </div>
    </div>
  )
}
