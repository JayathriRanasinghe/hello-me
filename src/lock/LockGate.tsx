import { useEffect, useState, type ReactNode } from 'react'
import { startAutoLock, useLock } from './lockStore'
import { LockScreen } from './LockScreen'

/** How long the unlock animation plays before the lock screen goes away. */
const OPENING_MS = 650

/**
 * Keeps the app behind the lock screen while locked. On a fresh start nothing of the journal is
 * rendered until the first unlock. Locking later (idle in the background, "Lock now") covers the app
 * and makes it inert instead of unmounting it, so writing that's still waiting to be saved isn't lost.
 */
export function LockGate({ children }: { children: ReactNode }) {
  const locked = useLock((s) => s.locked)
  const [shown, setShown] = useState(!locked)
  const [opening, setOpening] = useState(false)
  const [wasLocked, setWasLocked] = useState(locked)

  // Unlocked just now: render the app and play the opening animation (state adjusted during render).
  if (wasLocked !== locked) {
    setWasLocked(locked)
    if (!locked) {
      setShown(true)
      setOpening(true)
    }
  }

  useEffect(() => {
    if (!opening) return
    const t = setTimeout(() => setOpening(false), OPENING_MS)
    return () => clearTimeout(t)
  }, [opening])

  useEffect(() => startAutoLock(), [])

  const covered = locked || opening
  return (
    <>
      {shown && (
        <div className="h-full" inert={covered} aria-hidden={covered || undefined}>
          {children}
        </div>
      )}
      {covered && <LockScreen opening={!locked} />}
    </>
  )
}
