import { dayAndMonth, type GoodThing, type MonthlySummary } from './buildMonthly'
import { Jar } from './Jar'

interface JarPageProps {
  monthWord: string
  summary: MonthlySummary | undefined
  picked: GoodThing | null
  onPick: () => void
}

export const EMPTY_JAR =
  'Your jar is empty for now. Every good thing you write on a daily page is folded and kept here.'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 @max-sm/page:flex @max-sm/page:items-baseline @max-sm/page:justify-between @max-sm/page:gap-3">
      <dt className="text-[11px] font-semibold tracking-[.12em] text-muted uppercase @max-sm/page:shrink-0">
        {label}
      </dt>
      <dd
        className="mt-1 truncate font-serif text-[22px] font-semibold text-ink @max-sm/page:mt-0 @max-sm/page:text-xl"
        title={value}
      >
        {value}
      </dd>
    </div>
  )
}

/** Left page: the jar, the month's count, three small stats and "pick a memory". */
export function JarPage({ monthWord, summary, picked, onPick }: JarPageProps) {
  const empty = summary !== undefined && summary.count === 0

  return (
    <div className="flex h-full min-h-0 flex-col items-center gap-3 font-sans text-ink @max-[27rem]/page:-mx-2 @max-[27rem]/page:gap-2.5 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:px-2 @max-[27rem]/page:pb-1">
      <div className="self-stretch text-xs font-semibold tracking-[.14em] text-muted uppercase">
        End of the month
      </div>
      <h2 className="-mt-2.5 self-stretch font-serif text-[36px] leading-tight font-bold text-gratitude @max-[27rem]/page:-mt-1.5 @max-[27rem]/page:text-[30px]">
        {monthWord}'s good things
      </h2>
      <Jar
        count={summary?.count ?? 0}
        className={`shrink-0 ${picked ? 'h-[124px] w-[108px] @max-[27rem]/page:h-[92px] @max-[27rem]/page:w-[80px]' : 'h-[172px] w-[150px] @max-[27rem]/page:h-[132px] @max-[27rem]/page:w-[115px]'}`}
      />

      {summary === undefined ? (
        <p className="font-serif text-lg text-muted italic">Opening the jar…</p>
      ) : empty ? (
        <p className="max-w-[340px] text-center font-serif text-lg leading-snug text-muted italic">
          {EMPTY_JAR}
        </p>
      ) : (
        <>
          <div className="flex items-baseline gap-3 @max-[27rem]/page:gap-2.5">
            <div className="font-serif text-[56px] leading-none font-bold text-gratitude @max-[27rem]/page:text-[44px]">
              {summary.count}
            </div>
            <div className="text-[15px] text-muted">
              {summary.count === 1 ? 'good thing' : 'good things'} in the jar this month
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3 self-stretch border-y border-[#E1D2B0] py-3 text-center @max-sm/page:grid-cols-1 @max-sm/page:gap-1.5 @max-sm/page:py-2 @max-sm/page:text-left">
            <Stat label="Most thanked" value={summary.mostThanked ?? '—'} />
            <Stat
              label="Brightest day"
              value={summary.brightestDay ? dayAndMonth(summary.brightestDay) : '—'}
            />
            <Stat label="Days written" value={`${summary.daysWritten} of ${summary.daysElapsed}`} />
          </dl>
          <button
            type="button"
            onClick={onPick}
            className="h-11 shrink-0 cursor-pointer rounded-full border-[1.5px] border-gratitude bg-transparent px-[22px] text-sm font-semibold text-[#8E3046] hover:bg-tab-gratitude/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gratitude"
          >
            {picked ? 'Pick another memory' : 'Pick a memory from the jar'}
          </button>
        </>
      )}

      <div aria-live="polite" className="w-full max-w-[380px] shrink-0">
        {picked && (
          <div className="rotate-[-1deg] bg-tab-gratitude px-4 py-2.5 shadow-[0_4px_10px_rgba(0,0,0,.15)] ring-2 ring-gratitude/60">
            <div className="text-xs font-semibold tracking-[.12em] text-[#5A4632] uppercase">
              <span className="sr-only">Unfolded from the jar: </span>
              {dayAndMonth(picked.date)}
            </div>
            <p className="line-clamp-2 font-hand text-[24px] leading-[1.15] text-ink">{picked.text}</p>
          </div>
        )}
      </div>
    </div>
  )
}
