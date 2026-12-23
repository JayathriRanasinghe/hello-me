import { useId, useState, type FormEvent } from 'react'
import { isValidPasscode, LOCK_AFTER_CHOICES, MAX_DIGITS, MIN_DIGITS, useLock } from '@/lock'
import { useSettingsPanel } from './panelStore'
import { sectionHeading, settingsButton } from './styles'

type Mode = 'idle' | 'set' | 'change' | 'off'

const field =
  'min-h-11 w-full rounded-lg border border-line-strong bg-paper px-3 font-sans text-lg tracking-[.3em] text-ink outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/30'

/** Settings → App lock: a passcode asked for when Hello, Me opens or comes back from the background. */
export function LockSection() {
  const config = useLock((s) => s.config)
  const [mode, setMode] = useState<Mode>('idle')
  const enabled = config !== null

  return (
    <section aria-labelledby="lock-heading" className="mt-6">
      <h3 id="lock-heading" className={sectionHeading}>
        App lock
      </h3>
      {mode === 'idle' ? (
        enabled ? (
          <LockOn onChange={() => setMode('change')} onTurnOff={() => setMode('off')} />
        ) : (
          <>
            <p className="text-sm text-muted">
              Ask for a passcode whenever Hello, Me opens, even when Google signs you in automatically.
            </p>
            <button type="button" onClick={() => setMode('set')} className={`${settingsButton.primary} mt-3`}>
              <PadlockIcon /> Set a passcode
            </button>
          </>
        )
      ) : (
        <PasscodeForm mode={mode} onDone={() => setMode('idle')} />
      )}
      <p className="mt-3 text-xs text-muted">
        The lock keeps people out of the app on this device. It doesn't encrypt your journal, and each device
        has its own passcode.
      </p>
    </section>
  )
}

function LockOn({ onChange, onTurnOff }: { onChange: () => void; onTurnOff: () => void }) {
  const lockAfterMs = useLock((s) => s.config?.lockAfterMs ?? 60_000)
  const setLockAfter = useLock((s) => s.setLockAfter)
  const lockNow = useLock((s) => s.lockNow)
  const hide = useSettingsPanel((s) => s.hide)
  const selectId = useId()
  return (
    <>
      <p className="flex items-center gap-2 text-sm font-semibold text-ink">
        <PadlockIcon /> On
      </p>
      <label htmlFor={selectId} className="mt-3 block text-sm text-muted">
        Lock when Hello, Me has been in the background
      </label>
      <select
        id={selectId}
        value={lockAfterMs}
        onChange={(e) => setLockAfter(Number(e.target.value))}
        className="mt-1 min-h-11 w-full rounded-lg border border-line-strong bg-paper px-3 text-sm text-ink"
      >
        {LOCK_AFTER_CHOICES.map((c) => (
          <option key={c.ms} value={c.ms}>
            {c.label}
          </option>
        ))}
      </select>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            hide()
            lockNow()
          }}
          className={settingsButton.primary}
        >
          Lock now
        </button>
        <button type="button" onClick={onChange} className={settingsButton.secondary}>
          Change passcode
        </button>
        <button type="button" onClick={onTurnOff} className={settingsButton.dangerOutline}>
          Turn off
        </button>
      </div>
    </>
  )
}

/** Set, change or turn off: asks for the current passcode where needed, and the new one twice. */
function PasscodeForm({ mode, onDone }: { mode: Exclude<Mode, 'idle'>; onDone: () => void }) {
  const verify = useLock((s) => s.verify)
  const setPasscode = useLock((s) => s.setPasscode)
  const disable = useLock((s) => s.disable)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const ids = { current: useId(), next: useId(), again: useId(), error: useId() }
  const needsCurrent = mode !== 'set'
  const needsNew = mode !== 'off'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (needsNew && !isValidPasscode(next)) return setError(`Use ${MIN_DIGITS} to ${MAX_DIGITS} digits.`)
    if (needsNew && next !== again) return setError("The two passcodes don't match.")
    setBusy(true)
    try {
      if (needsCurrent && !(await verify(current))) {
        setError('That isn\u2019t your current passcode.')
        return
      }
      if (mode === 'off') disable()
      else await setPasscode(next)
      onDone()
    } finally {
      setBusy(false)
    }
  }

  const digits = (set: (v: string) => void) => (e: { target: { value: string } }) =>
    set(e.target.value.replace(/\D/g, '').slice(0, MAX_DIGITS))
  const common = {
    type: 'password',
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    maxLength: MAX_DIGITS,
    className: field,
    'aria-describedby': error ? ids.error : undefined,
  }

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="flex flex-col gap-3 rounded-xl border border-line-strong p-4"
    >
      <p className="font-serif text-lg font-semibold">
        {mode === 'set' ? 'Set a passcode' : mode === 'change' ? 'Change passcode' : 'Turn off the lock'}
      </p>
      {needsCurrent && (
        <div>
          <label htmlFor={ids.current} className="text-sm text-muted">
            Current passcode
          </label>
          <input id={ids.current} {...common} value={current} onChange={digits(setCurrent)} autoFocus />
        </div>
      )}
      {needsNew && (
        <>
          <div>
            <label htmlFor={ids.next} className="text-sm text-muted">
              New passcode ({MIN_DIGITS}–{MAX_DIGITS} digits)
            </label>
            <input
              id={ids.next}
              {...common}
              value={next}
              onChange={digits(setNext)}
              autoFocus={!needsCurrent}
            />
          </div>
          <div>
            <label htmlFor={ids.again} className="text-sm text-muted">
              Type it again
            </label>
            <input id={ids.again} {...common} value={again} onChange={digits(setAgain)} />
          </div>
        </>
      )}
      {error && (
        <p id={ids.error} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className={mode === 'off' ? settingsButton.danger : settingsButton.primary}
        >
          {busy ? 'Checking…' : mode === 'off' ? 'Turn off' : 'Save passcode'}
        </button>
        <button type="button" onClick={onDone} className={settingsButton.secondary}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function PadlockIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" fill="currentColor" stroke="none" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" strokeLinecap="round" />
    </svg>
  )
}
