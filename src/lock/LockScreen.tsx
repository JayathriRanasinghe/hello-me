import { useCallback, useEffect, useState } from 'react'
import { SIGNED_IN_BEFORE_KEY } from '@/auth/authStore'
import { eraseThisDevice } from '@/data'
import { useLock } from './lockStore'
import './lock.css'

type View = 'enter' | 'forgot'

function wasSignedIn(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_BEFORE_KEY) === '1'
  } catch {
    return false
  }
}

function formatWait(ms: number): string {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Full-screen padlock with a number pad. `opening` plays the unlock animation before it goes away. */
export function LockScreen({ opening = false }: { opening?: boolean }) {
  const length = useLock((s) => s.config?.passcode.length ?? 4)
  const failures = useLock((s) => s.failures)
  const unlock = useLock((s) => s.unlock)
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(false)
  const [shake, setShake] = useState(0)
  const [message, setMessage] = useState('')
  const [view, setView] = useState<View>('enter')
  const [now, setNow] = useState(() => Date.now())

  const waitMs = Math.max(0, failures.until - now)
  const waiting = waitMs > 0

  // Tick the countdown while tries are paused.
  useEffect(() => {
    if (!waiting) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [waiting])

  const submit = useCallback(
    async (full: string) => {
      setChecking(true)
      const result = await unlock(full)
      setChecking(false)
      if (result === 'ok') return
      setCode('')
      setNow(Date.now())
      if (result === 'wrong') {
        setShake((n) => n + 1)
        setMessage('Wrong passcode')
      } else {
        setMessage('')
      }
    },
    [unlock],
  )

  const press = useCallback(
    (digit: string) => {
      if (checking || waiting || opening) return
      setMessage('')
      setCode((c) => {
        if (c.length >= length) return c
        const next = c + digit
        if (next.length === length) void submit(next)
        return next
      })
    },
    [checking, waiting, opening, length, submit],
  )

  const back = useCallback(() => {
    if (!checking) setCode((c) => c.slice(0, -1))
  }, [checking])

  useEffect(() => {
    if (view !== 'enter') return
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') back()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, press, back])

  const signedIn = wasSignedIn()

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-title"
      className={`lock-screen book-cloth fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-y-auto px-6 py-[max(24px,env(safe-area-inset-top))] font-sans text-forest ${
        opening ? 'lock-screen-leaving' : ''
      }`}
    >
      <Padlock open={opening} shakeKey={shake} />
      <h1 id="lock-title" className="mt-4 font-serif text-[32px] leading-tight font-semibold italic">
        hello, me
      </h1>

      {view === 'enter' ? (
        <>
          <p className="mt-1 text-[15px] font-medium" aria-live="polite">
            {opening
              ? 'Welcome back'
              : waiting
                ? `Too many tries. Try again in ${formatWait(waitMs)}`
                : message || 'Enter your passcode'}
          </p>

          <div className="mt-5 flex gap-3.5" aria-hidden="true">
            {Array.from({ length }, (_, i) => (
              <span
                key={i}
                className={`size-3.5 rounded-full border-2 border-forest transition-colors ${
                  i < code.length || opening ? 'bg-forest' : ''
                }`}
              />
            ))}
          </div>
          <p className="sr-only" aria-live="polite">
            {code.length} of {length} digits entered
          </p>

          <div className="mt-7 grid grid-cols-3 gap-x-6 gap-y-4" role="group" aria-label="Number pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <Key key={d} label={d} onPress={() => press(d)} disabled={waiting || opening} />
            ))}
            <span />
            <Key label="0" onPress={() => press('0')} disabled={waiting || opening} />
            <button
              type="button"
              onClick={back}
              disabled={code.length === 0}
              aria-label="Delete last digit"
              className="lock-key grid size-[72px] cursor-pointer place-items-center rounded-full text-forest disabled:opacity-30"
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1Z" />
                <path d="M17 9.5l-5 5M12 9.5l5 5" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setView('forgot')}
            className="mt-6 min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-forest"
          >
            Forgot passcode?
          </button>
        </>
      ) : (
        <ForgotPasscode signedIn={signedIn} onBack={() => setView('enter')} />
      )}
    </div>
  )
}

function Key({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      className="lock-key grid size-[72px] cursor-pointer place-items-center rounded-full bg-forest/10 font-serif text-[30px] font-medium text-forest transition-colors hover:bg-forest/20 active:bg-forest/30 disabled:cursor-default disabled:opacity-40"
    >
      {label}
    </button>
  )
}

function ForgotPasscode({ signedIn, onBack }: { signedIn: boolean; onBack: () => void }) {
  const [busy, setBusy] = useState(false)
  const start = async () => {
    setBusy(true)
    try {
      await eraseThisDevice()
    } finally {
      window.location.replace('/')
    }
  }
  return (
    <div className="mt-6 max-w-sm rounded-2xl bg-cream/90 p-5 text-forest shadow-lg">
      <p className="font-serif text-xl font-semibold">Forgot your passcode?</p>
      <p className="mt-2 text-[15px]">
        The passcode can't be recovered. You can remove the journal from this device and start again.
      </p>
      <p className="mt-2 text-[15px] font-semibold">
        {signedIn
          ? 'Then sign in with Google and your journal comes back from your Drive. Anything written since the last sync is lost.'
          : "This journal isn't backed up to Google Drive, so removing it deletes it for good."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void start()}
          disabled={busy}
          className="min-h-11 cursor-pointer rounded-full bg-[#8e3046] px-5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-70"
        >
          {busy ? 'Removing…' : 'Remove and start again'}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 cursor-pointer rounded-full border border-forest/40 px-5 text-sm font-semibold hover:bg-forest/10"
        >
          Back
        </button>
      </div>
    </div>
  )
}

/** The padlock: the shackle lifts and swings open on unlock; the lock shakes on a wrong code. */
function Padlock({ open, shakeKey }: { open: boolean; shakeKey: number }) {
  return (
    <svg
      key={shakeKey}
      width="104"
      height="124"
      viewBox="0 0 120 144"
      aria-hidden="true"
      className={`lock-padlock ${shakeKey > 0 ? 'lock-shake' : ''}`}
    >
      <path
        className={`lock-shackle ${open ? 'lock-shackle-open' : ''}`}
        d="M34 66V44a26 26 0 0 1 52 0v22"
        fill="none"
        stroke="var(--color-forest)"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <rect x="14" y="60" width="92" height="76" rx="16" fill="var(--color-forest)" />
      <rect x="14" y="60" width="92" height="10" rx="5" fill="rgb(255 255 255 / .08)" />
      {/* keyhole */}
      <circle cx="60" cy="92" r="9" fill="var(--color-sage)" />
      <path d="M55.5 96h9l2.5 18h-14Z" fill="var(--color-sage)" />
    </svg>
  )
}
