import { useEffect, useId, useRef, useState } from 'react'
import { settingsRepo, useSettings } from '@/data'

const SAVE_DELAY_MS = 600

function saveName(ownerName: string) {
  settingsRepo.update({ ownerName }).catch((err: unknown) => console.error('Could not save your name', err))
}

/** The "Ex libris" card with the owner's name, saved as they type. */
export function Bookplate({ year }: { year: string }) {
  const settings = useSettings()
  const inputId = useId()
  // null = not edited yet: show whatever is stored.
  const [draft, setDraft] = useState<string | null>(null)
  const pending = useRef<string | null>(null)

  useEffect(() => {
    if (draft === null) return
    pending.current = draft
    const t = setTimeout(() => {
      pending.current = null
      saveName(draft)
    }, SAVE_DELAY_MS)
    return () => clearTimeout(t)
  }, [draft])

  // Save a last keystroke that is still waiting when the page turns.
  useEffect(
    () => () => {
      if (pending.current !== null) saveName(pending.current)
    },
    [],
  )

  const value = draft ?? settings?.ownerName ?? ''

  return (
    <div
      className="flex w-full max-w-[340px] flex-col gap-3.5 rounded-[14px] border border-forest bg-paper px-8 py-9 text-center @max-[27rem]/page:gap-2.5 @max-[27rem]/page:px-5 @max-[27rem]/page:py-7 shadow-[0_6px_18px_rgb(0_0_0/.3)]"
      style={{
        backgroundImage: 'radial-gradient(rgb(120 90 50 / .05) 1px, transparent 1px)',
        backgroundSize: '6px 6px',
      }}
    >
      <p className="font-serif text-[15px] tracking-[.18em] text-muted uppercase">Ex libris</p>
      <label
        htmlFor={inputId}
        className="font-serif text-[22px] text-muted italic @max-[27rem]/page:text-[20px]"
      >
        This journal belongs to
      </label>
      <input
        id={inputId}
        type="text"
        value={value}
        maxLength={40}
        autoComplete="name"
        spellCheck={false}
        disabled={settings === undefined && draft === null}
        placeholder="your name"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (pending.current !== null) {
            saveName(pending.current)
            pending.current = null
          }
        }}
        className="min-h-12 w-full border-0 border-b border-line-strong bg-transparent pb-1 text-center font-hand text-[38px] text-ink @max-[27rem]/page:text-[32px] outline-none placeholder:text-muted focus-visible:border-ink focus-visible:bg-chip/50"
      />
      <p className="font-serif text-[17px] text-muted">Begun in {year}</p>
    </div>
  )
}
