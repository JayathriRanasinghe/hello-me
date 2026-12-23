import { useEffect, useRef } from 'react'
import { useNarrowBook } from '@/book'
import { steps } from './steps'
import { useWelcome } from './welcomeStore'

/**
 * A short guide on someone's first visit: five small cards, Back / Next, Skip at any time, and
 * "Start writing" at the end, which opens today's page, or "Open Settings". Settings can show it again.
 */
export function WelcomeGuide({
  onStart,
  onOpenSettings,
}: {
  onStart: () => void
  onOpenSettings: () => void
}) {
  const { open, step, go, done } = useWelcome()
  const narrow = useNarrowBook()
  const all = steps(narrow)
  const last = step === all.length - 1
  const s = all[Math.min(step, all.length - 1)]
  const primaryRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) primaryRef.current?.focus()
  }, [open, step])

  useEffect(() => {
    if (!open) return
    // Keys belong to the guide while it's open: arrows step through it instead of turning the book.
    const onKey = (e: KeyboardEvent) => {
      const { step: at } = useWelcome.getState()
      if (e.key === 'Escape') useWelcome.getState().done()
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(Math.min(at + 1, all.length - 1))
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(Math.max(at - 1, 0))
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [open, go, all.length])

  if (!open) return null

  const finish = () => {
    done()
    onStart()
  }
  const toSettings = () => {
    done()
    onOpenSettings()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        aria-describedby="welcome-body"
        className="book-paper relative flex w-full max-w-[480px] flex-col items-center rounded-t-2xl px-7 pt-7 pb-[max(24px,env(safe-area-inset-bottom))] text-center font-sans text-ink shadow-[0_-10px_40px_rgb(0_0_0/.35)] sm:rounded-2xl sm:pb-7"
      >
        <button
          type="button"
          onClick={done}
          className="absolute top-3 right-3 min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold text-muted hover:bg-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Skip
        </button>
        <div className="mt-4">{s.art}</div>
        <h2 id="welcome-title" className="mt-4 font-serif text-[30px] leading-tight font-semibold">
          {s.title}
        </h2>
        <p
          id="welcome-body"
          className="mt-3 text-[16px] leading-relaxed text-muted [&_b]:font-semibold [&_b]:text-ink"
        >
          {s.body}
        </p>

        <div className="mt-6 flex gap-2" aria-label={`Step ${step + 1} of ${all.length}`} role="img">
          {all.map((_, i) => (
            <span
              key={i}
              className={`size-2.5 rounded-full ${i === step ? 'bg-button' : 'bg-line-strong'}`}
            />
          ))}
        </div>

        <div className="mt-6 flex w-full flex-wrap gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={() => go(step - 1)}
              className="min-h-12 flex-1 cursor-pointer rounded-full border border-line-strong px-4 text-[15px] font-semibold text-ink hover:bg-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Back
            </button>
          )}
          {last && (
            <button
              type="button"
              onClick={toSettings}
              className="min-h-12 flex-1 cursor-pointer rounded-full border border-line-strong px-4 text-[15px] font-semibold whitespace-nowrap text-ink hover:bg-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Open Settings
            </button>
          )}
          <button
            ref={primaryRef}
            type="button"
            onClick={last ? finish : () => go(step + 1)}
            className={`min-h-12 cursor-pointer rounded-full bg-button px-4 text-[15px] font-semibold text-button-text hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              last ? 'basis-full' : 'flex-1'
            }`}
          >
            {last ? 'Start writing' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
