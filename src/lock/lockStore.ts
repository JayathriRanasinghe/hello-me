import { create } from 'zustand'
import { checkPasscode, hashPasscode, lockoutMs, type StoredPasscode } from './passcode'

/** Per-device lock settings in localStorage (prefixed, so "remove from this device" clears them). */
export const LOCK_KEY = 'hello-me:lock'
const FAILURES_KEY = 'hello-me:lockFailures'

/** How long the app may sit in the background before it locks: 0 = as soon as you leave it. */
export const LOCK_AFTER_CHOICES = [
  { ms: 0, label: 'Immediately' },
  { ms: 60_000, label: 'After 1 minute' },
  { ms: 5 * 60_000, label: 'After 5 minutes' },
  { ms: 15 * 60_000, label: 'After 15 minutes' },
] as const

interface LockConfig {
  passcode: StoredPasscode
  lockAfterMs: number
}

interface Failures {
  count: number
  /** Epoch ms until which no tries are accepted. */
  until: number
}

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage blocked: the lock can't be kept anyway.
  }
}

function loadConfig(): LockConfig | null {
  const c = read<LockConfig>(LOCK_KEY)
  return c?.passcode?.v === 1 && typeof c.lockAfterMs === 'number' ? c : null
}

export interface LockState {
  config: LockConfig | null
  locked: boolean
  failures: Failures
  /** Turn the lock on, or change the passcode. */
  setPasscode: (code: string) => Promise<void>
  setLockAfter: (ms: number) => void
  /** Turn the lock off (the caller has already checked the current passcode). */
  disable: () => void
  lockNow: () => void
  /** Try a passcode: 'ok', 'wrong', or 'wait' while too many recent misses. */
  unlock: (code: string) => Promise<'ok' | 'wrong' | 'wait'>
  /** Check a passcode without changing the lock (for Settings). */
  verify: (code: string) => Promise<boolean>
}

export const useLock = create<LockState>((set, get) => {
  const config = loadConfig()
  return {
    config,
    locked: config !== null,
    failures: read<Failures>(FAILURES_KEY) ?? { count: 0, until: 0 },

    setPasscode: async (code) => {
      const passcode = await hashPasscode(code)
      const next = { passcode, lockAfterMs: get().config?.lockAfterMs ?? 60_000 }
      write(LOCK_KEY, next)
      set({ config: next })
    },

    setLockAfter: (ms) => {
      const c = get().config
      if (!c) return
      const next = { ...c, lockAfterMs: ms }
      write(LOCK_KEY, next)
      set({ config: next })
    },

    disable: () => {
      write(LOCK_KEY, null)
      write(FAILURES_KEY, null)
      set({ config: null, locked: false, failures: { count: 0, until: 0 } })
    },

    lockNow: () => {
      if (get().config) set({ locked: true })
    },

    unlock: async (code) => {
      const { config: c, failures } = get()
      if (!c) {
        set({ locked: false })
        return 'ok'
      }
      if (Date.now() < failures.until) return 'wait'
      if (await checkPasscode(code, c.passcode)) {
        write(FAILURES_KEY, null)
        set({ locked: false, failures: { count: 0, until: 0 } })
        return 'ok'
      }
      const count = failures.count + 1
      const next = { count, until: Date.now() + lockoutMs(count) }
      write(FAILURES_KEY, next)
      set({ failures: next })
      return 'wrong'
    },

    verify: async (code) => {
      const c = get().config
      return c ? checkPasscode(code, c.passcode) : false
    },
  }
})

/** Locks the app once it has been in the background for the chosen time. Returns a cleanup. */
export function startAutoLock(): () => void {
  let hiddenAt: number | null = null
  const onVisibility = () => {
    const { config, lockNow } = useLock.getState()
    if (!config) return
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      // "Immediately" locks now, so the app switcher's snapshot shows the lock, not the journal.
      if (config.lockAfterMs === 0) lockNow()
    } else if (hiddenAt !== null) {
      if (Date.now() - hiddenAt >= config.lockAfterMs) lockNow()
      hiddenAt = null
    }
  }
  document.addEventListener('visibilitychange', onVisibility)
  return () => document.removeEventListener('visibilitychange', onVisibility)
}
