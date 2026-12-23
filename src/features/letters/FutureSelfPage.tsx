import { useId, useState } from 'react'
import { letterRepo, type Letter } from '@/data'
import { longDate, today } from '@/lib/dates'
import { newId } from '@/lib/ids'
import { Envelope } from './Envelope'
import {
  daysToGoLabel,
  daysUntil,
  defaultOpensOn,
  futureTitle,
  isValidOpensOn,
  minOpensOn,
  partitionFuture,
} from './letters'
import { Overlay, primaryButton, ruledText, secondaryButton } from './Overlay'

/** Right page: sealed letters to my future self. */
export function FutureSelfPage({ letters }: { letters: Letter[] | undefined }) {
  const now = today()
  const { sealed, openable } = partitionFuture(letters ?? [], now)
  const next = sealed[0]
  const [writing, setWriting] = useState(false)
  const [reading, setReading] = useState<Letter | null>(null)

  return (
    <div className="relative flex h-full flex-col items-center gap-3.5 text-ink @max-[27rem]/page:gap-3">
      {/* Everything but the button scrolls on a short phone page; the overlays stay outside so they cover the page. */}
      <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-3.5 @max-[27rem]/page:-mx-2 @max-[27rem]/page:w-[calc(100%+1rem)] @max-[27rem]/page:gap-3 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:px-2 @max-[27rem]/page:pb-3">
        <h2 className="self-start font-serif text-lg text-muted italic">To my future self</h2>

        {letters === undefined ? (
          <p className="font-sans text-sm text-muted">Finding your letters…</p>
        ) : (
          <>
            <Envelope title={next ? next.title : 'To me, one day'} empty={!next} />
            {next ? (
              <>
                <div className="flex flex-col items-center gap-1 text-center">
                  <p className="font-serif text-[26px] font-semibold @max-[27rem]/page:text-[22px] @max-[27rem]/page:leading-tight">
                    Sealed until {longDate(next.opensOn as string)}
                  </p>
                  <p className="font-sans text-sm text-muted">
                    Written {longDate(next.writtenOn)}.
                    {sealed.length > 1 && ` ${sealed.length - 1} more sealed after this one.`}
                  </p>
                </div>
                <p className="flex items-baseline gap-3 leading-none">
                  <span className="font-serif text-[56px] font-bold text-letters @max-[27rem]/page:text-[44px]">
                    {daysUntil(now, next.opensOn as string)}
                  </span>
                  <span className="font-sans text-[13px] font-semibold tracking-[.12em] text-muted uppercase @max-[27rem]/page:text-sm">
                    {daysToGoLabel(daysUntil(now, next.opensOn as string))}
                  </span>
                </p>
              </>
            ) : (
              <p className="text-center font-sans text-sm text-muted">
                No sealed letters yet. Write one now and the book keeps it out of sight until the day you
                choose.
              </p>
            )}

            {openable.length > 0 && (
              <section aria-label="Ready to open" className="w-full">
                <h3 className="font-sans text-xs font-semibold tracking-[.12em] text-muted uppercase">
                  Ready to open
                </h3>
                <ul className="mt-1 flex max-h-[88px] flex-col overflow-y-auto @max-[27rem]/page:max-h-none">
                  {openable.map((l) => (
                    <li key={l.id}>
                      <button
                        type="button"
                        onClick={() => setReading(l)}
                        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 border-b border-line bg-transparent px-1 text-left hover:bg-chip/50 focus-visible:outline-2 focus-visible:outline-ink"
                      >
                        <span className="min-w-0 font-hand text-2xl">{l.title}</span>
                        <span className="shrink-0 font-sans text-[13px] font-semibold text-letters @max-[27rem]/page:text-sm">
                          Open letter
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>

      {letters !== undefined && (
        <button type="button" onClick={() => setWriting(true)} className={`${primaryButton} shrink-0`}>
          Write a new letter
        </button>
      )}

      {writing && <FutureLetterEditor onDone={() => setWriting(false)} />}
      {reading && (
        <Overlay title={reading.title} onClose={() => setReading(null)}>
          <p className="shrink-0 font-sans text-[13px] text-muted @max-[27rem]/page:text-sm">
            Written {longDate(reading.writtenOn)} · opened {longDate(reading.opensOn as string)}
          </p>
          <article tabIndex={0} aria-label={reading.title} className={ruledText}>
            {reading.body}
          </article>
          <button
            type="button"
            onClick={() => setReading(null)}
            className={`${secondaryButton} shrink-0 self-start`}
          >
            Fold it away
          </button>
        </Overlay>
      )}
    </div>
  )
}

function FutureLetterEditor({ onDone }: { onDone: () => void }) {
  const now = today()
  const [body, setBody] = useState('Dear me,\n')
  const [opensOn, setOpensOn] = useState(defaultOpensOn(now))
  const bodyId = useId()
  const dateId = useId()
  const hintId = useId()
  const valid = isValidOpensOn(opensOn, now) && body.trim().length > 0

  const seal = () => {
    if (!valid) return
    letterRepo
      .save({ id: newId(), kind: 'future', title: futureTitle(opensOn), body, writtenOn: now, opensOn })
      .catch((err: unknown) => console.error('Could not seal the letter', err))
    onDone()
  }

  return (
    <Overlay title="Write to your future self" onClose={onDone}>
      <label htmlFor={bodyId} className="sr-only">
        Letter
      </label>
      <textarea
        id={bodyId}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className={`${ruledText} resize-none border-0 bg-transparent px-1 outline-none focus-visible:bg-chip/30`}
      />
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <label htmlFor={dateId} className="font-sans text-sm font-medium">
          Open on
        </label>
        <input
          id={dateId}
          type="date"
          value={opensOn}
          min={minOpensOn(now)}
          required
          aria-describedby={hintId}
          aria-invalid={!isValidOpensOn(opensOn, now)}
          onChange={(e) => setOpensOn(e.target.value)}
          className="min-h-11 rounded border border-line-strong bg-paper px-2 font-sans text-sm text-ink"
        />
      </div>
      <p id={hintId} className="shrink-0 font-sans text-[13px] text-muted @max-[27rem]/page:text-sm">
        {isValidOpensOn(opensOn, now)
          ? `Once sealed, the book keeps it out of sight until ${longDate(opensOn)}. It's tucked away, not locked: it's saved like the rest of your journal.`
          : 'Pick a day from tomorrow on.'}
      </p>
      <div className="flex shrink-0 flex-wrap gap-3">
        <button type="button" onClick={seal} disabled={!valid} className={primaryButton}>
          Seal the letter
        </button>
        <button type="button" onClick={onDone} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </Overlay>
  )
}
