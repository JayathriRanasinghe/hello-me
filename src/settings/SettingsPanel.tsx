import { useEffect, useRef } from 'react'
import { THEMES, useAppearance, type ColorMode } from './appearance'
import { useWelcome } from '@/welcome'
import { useSettingsPanel } from './panelStore'
import { BackupSection } from './BackupSection'
import { DeviceSection } from './DeviceSection'
import { LockSection } from './LockSection'
import { SyncSection } from './SyncSection'

const MODES: { id: ColorMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'Match device' },
]

/** The settings sheet: slides up from the bottom on phones, a centred card on wider screens. */
export function SettingsPanel() {
  const open = useSettingsPanel((s) => s.open)
  const hide = useSettingsPanel((s) => s.hide)
  const { theme, mode, setTheme, setMode } = useAppearance()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        hide()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      opener?.focus?.()
    }
  }, [open, hide])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 bg-black/45" onClick={hide} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="book-paper relative flex max-h-[88dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-2xl font-sans text-ink shadow-[0_-10px_40px_rgb(0_0_0/.35)] sm:rounded-2xl"
      >
        {/* Scrolls inside the rounded frame, so the scrollbar can't square off its corners. */}
        <div className="settings-scroll min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-7 sm:pt-6 sm:pb-7">
          <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2 id="settings-title" className="font-serif text-[28px] font-semibold">
              Settings
            </h2>
            <button
              ref={closeRef}
              type="button"
              onClick={hide}
              aria-label="Close settings"
              className="grid size-11 cursor-pointer place-items-center rounded-full text-muted hover:bg-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <fieldset className="mt-4">
            <legend className="mb-2 text-xs font-semibold tracking-[.12em] text-label uppercase">
              Appearance
            </legend>
            <div className="grid grid-cols-3 gap-1 rounded-full bg-chip p-1">
              {MODES.map((m) => (
                <label
                  key={m.id}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full px-2 text-center text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-ink ${
                    mode === m.id ? 'bg-paper text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  <input
                    type="radio"
                    name="color-mode"
                    value={m.id}
                    checked={mode === m.id}
                    onChange={() => setMode(m.id)}
                    className="sr-only"
                  />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-6">
            <legend className="mb-2 text-xs font-semibold tracking-[.12em] text-label uppercase">
              Cover theme
            </legend>
            <div className="grid grid-cols-5 gap-2">
              {THEMES.map((t) => {
                const selected = theme === t.id
                return (
                  <label
                    key={t.id}
                    className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 has-focus-visible:outline-2 has-focus-visible:outline-ink"
                  >
                    <input
                      type="radio"
                      name="cover-theme"
                      value={t.id}
                      checked={selected}
                      onChange={() => setTheme(t.id)}
                      className="sr-only"
                    />
                    {/* A tiny closed book in the theme's colours. */}
                    <span
                      aria-hidden="true"
                      className={`relative block aspect-[3/4] w-full max-w-14 rounded-[3px_8px_8px_3px] shadow-sm transition-transform group-hover:-translate-y-0.5 ${
                        selected ? 'ring-[3px] ring-ink ring-offset-2 ring-offset-paper' : ''
                      }`}
                      style={{ backgroundColor: t.cover }}
                    >
                      <span
                        className="absolute inset-y-0 left-0 w-1.5 opacity-20"
                        style={{ backgroundColor: t.accent }}
                      />
                      <span
                        className="absolute inset-y-0 right-[22%] w-1"
                        style={{ backgroundColor: t.accent }}
                      />
                    </span>
                    <span className={`text-xs ${selected ? 'font-semibold text-ink' : 'text-muted'}`}>
                      {t.name}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <p className="mt-3 text-xs text-muted">Appearance is saved on this device only.</p>

          <SyncSection />
          <LockSection />
          <BackupSection />
          <DeviceSection />

          <section aria-labelledby="help-heading" className="mt-6">
            <h3
              id="help-heading"
              className="mb-2 text-xs font-semibold tracking-[.12em] text-label uppercase"
            >
              Help
            </h3>
            <button
              type="button"
              onClick={() => {
                hide()
                useWelcome.getState().show()
              }}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-ink hover:bg-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Show the welcome guide
            </button>
          </section>

          <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener"
              className="font-semibold text-ink underline underline-offset-4"
            >
              Privacy policy
            </a>
            {' · '}
            <a
              href="https://github.com/JayathriRanasinghe/hello-me"
              target="_blank"
              rel="noopener"
              className="underline underline-offset-4"
            >
              Source code
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
