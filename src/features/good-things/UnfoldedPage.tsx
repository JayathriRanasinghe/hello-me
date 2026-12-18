import { dayAndMonth, type GoodThing, type MonthlySummary } from './buildMonthly'
import { EMPTY_JAR } from './JarPage'
import { notesToShow, noteStyle } from './notes'

interface UnfoldedPageProps {
  summary: MonthlySummary | undefined
  picked: GoodThing | null
}

/** Right page: a grid of pastel notes from this month's jar. */
export function UnfoldedPage({ summary, picked }: UnfoldedPageProps) {
  const notes = summary ? notesToShow(summary.goodThings, picked) : []

  return (
    <div className="flex h-full min-h-0 flex-col gap-[18px] font-sans text-ink @max-[27rem]/page:-mx-2 @max-[27rem]/page:gap-3.5 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:px-2 @max-[27rem]/page:pb-2">
      <h2 className="font-serif text-[22px] text-muted italic">Unfolded from the jar</h2>
      {summary !== undefined && notes.length === 0 && (
        <div className="m-auto flex max-w-[340px] flex-col items-center gap-4 text-center">
          <div
            className="h-[120px] w-[180px] rotate-[-2deg] @max-[27rem]/page:h-[96px] @max-[27rem]/page:w-[144px] border-2 border-dashed border-muted/50 bg-tab-gratitude/40"
            aria-hidden="true"
          />
          <p className="font-hand text-[26px] leading-tight text-ink @max-[27rem]/page:text-[24px]">
            {EMPTY_JAR}
          </p>
        </div>
      )}
      {notes.length > 0 && (
        <ul className="grid grid-cols-2 gap-[18px] @max-[27rem]/page:gap-3.5 @max-[27rem]/page:pt-1">
          {notes.map((note, i) => {
            const style = noteStyle(i)
            const isPicked = picked !== null && note === picked
            return (
              <li
                key={`${note.date}-${i}-${note.text}`}
                className={`flex h-[140px] min-w-0 flex-col overflow-hidden px-4 py-3.5 @max-[27rem]/page:h-[124px] @max-[27rem]/page:px-3 @max-[27rem]/page:py-3 shadow-[0_4px_10px_rgba(0,0,0,.13)] ${style.bg} ${style.tilt} ${
                  isPicked ? 'ring-2 ring-gratitude/70' : ''
                }`}
              >
                <div className="text-xs font-semibold tracking-[.12em] text-[#5A4632] uppercase">
                  {isPicked && <span className="sr-only">Just picked: </span>}
                  {dayAndMonth(note.date)}
                </div>
                <p className="mt-1.5 min-h-0 overflow-y-auto font-hand text-2xl leading-[1.15] break-words text-ink">
                  {note.text}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
