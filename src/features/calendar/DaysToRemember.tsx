import type { ISOMonth } from '@/data/models'
import { addDays, addMonths, longDate, today } from '@/lib/dates'
import { poyaDaysFrom, upcomingAfter, type SpecialDay } from './holidays'
import { buildIcs } from './ics'

const UPCOMING = 3

interface Props {
  month: ISOMonth
  /** The month's days; null when its year has no data yet. */
  special: SpecialDay[] | null
  /** undefined while settings load. */
  reminders: boolean | undefined
  onToggleReminders: () => void
}

function shortWhen(date: string): string {
  return longDate(date).split(' ').slice(0, 2).join(' ') // "23 December"
}

function downloadIcs(reminders: boolean) {
  const days = poyaDaysFrom(today())
  const ics = buildIcs(days, { reminders, calendarName: 'Poya days (Hello, Me)' })
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'poya-days.ics'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Right page: this month's Poya days and holidays, what comes next, and reminders. */
export function DaysToRemember({ month, special, reminders, onToggleReminders }: Props) {
  const monthEnd = addDays(`${addMonths(month, 1)}-01`, -1)
  const upcoming = upcomingAfter(monthEnd, UPCOMING)
  const year = month.slice(0, 4)
  const canExport = poyaDaysFrom(today()).length > 0

  return (
    <div className="flex h-full flex-col gap-4 text-ink @max-[27rem]/page:gap-3">
      <h2 className="shrink-0 font-serif text-[30px] font-bold @max-[27rem]/page:text-[26px] @max-[27rem]/page:leading-tight">
        Days to remember
      </h2>

      <div className="-mr-2 min-h-0 grow overflow-y-auto pr-2">
        {special === null ? (
          <p className="rounded-md border border-dashed border-[#b7a47e] p-4 font-sans text-sm leading-relaxed text-muted">
            Poya and holiday dates for {year} haven't been added yet.{' '}
            <span className="text-diary underline underline-offset-2">
              Contributors: see CONTRIBUTING.md to add src/features/calendar/data/{year}.json.
            </span>
          </p>
        ) : special.length === 0 ? (
          <p className="font-sans text-sm text-muted">No Poya days or public holidays this month.</p>
        ) : (
          <DayList days={special} />
        )}
        {upcoming.length > 0 && (
          <>
            <h3 className="mt-4 font-sans text-xs font-semibold tracking-[.12em] text-muted uppercase">
              Coming up
            </h3>
            <DayList days={upcoming} />
          </>
        )}
      </div>

      <button
        type="button"
        aria-pressed={reminders ?? false}
        disabled={reminders === undefined}
        onClick={onToggleReminders}
        className="flex min-h-14 shrink-0 cursor-pointer items-center justify-between gap-4 rounded bg-transparent px-1 text-left font-sans text-[15px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-wait disabled:opacity-70"
      >
        Remind me the evening before each Poya
        <span
          aria-hidden="true"
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${reminders ? 'bg-calendar' : 'bg-[#8a7a66]'}`}
        >
          <span
            className={`absolute top-[3px] size-[22px] rounded-full bg-white transition-[left] ${reminders ? 'left-[23px]' : 'left-[3px]'}`}
          />
        </span>
      </button>

      <button
        type="button"
        disabled={!canExport}
        onClick={() => downloadIcs(reminders ?? false)}
        className="min-h-11 shrink-0 cursor-pointer self-start rounded-full border-[1.5px] border-calendar bg-transparent px-[22px] font-sans text-sm font-semibold text-calendar hover:bg-tab-calendar/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60"
      >
        Add Poya days to my calendar
      </button>
    </div>
  )
}

function DayList({ days }: { days: SpecialDay[] }) {
  return (
    <ul className="flex flex-col">
      {days.map((d) => (
        <li
          key={`${d.date}-${d.name}`}
          className="flex items-center gap-4 border-b border-[#e1d2b0] py-3 @max-[27rem]/page:gap-3 @max-[27rem]/page:py-2.5"
        >
          <span
            aria-hidden="true"
            className={`size-3 shrink-0 rounded-full ${d.kind === 'poya' ? 'bg-poya' : 'border-2 border-gratitude'}`}
          />
          <div className="min-w-0 grow">
            <p className="font-serif text-xl leading-tight font-semibold @max-[27rem]/page:text-lg">
              {d.name}
              <span className="sr-only">{d.kind === 'poya' ? ' (Poya)' : ' (holiday)'}</span>
            </p>
            {d.note && (
              <p className="mt-0.5 font-sans text-[13px] text-muted @max-[27rem]/page:text-sm">{d.note}</p>
            )}
          </div>
          <time
            dateTime={d.date}
            className="shrink-0 font-serif text-lg text-muted italic @max-[27rem]/page:text-base"
          >
            {shortWhen(d.date)}
          </time>
        </li>
      ))}
    </ul>
  )
}
