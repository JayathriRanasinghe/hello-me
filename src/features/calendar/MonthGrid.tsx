import type { ISODate, ISOMonth } from '@/data/models'
import { longDate, monthName } from '@/lib/dates'
import { WEEKDAYS, monthGrid } from './grid'
import type { SpecialDay } from './holidays'

const FULL_WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** A Sun–Sat month table: Poya days filled, holidays ringed, today ringed in ink. */
export function MonthGrid({
  month,
  special,
  today,
}: {
  month: ISOMonth
  special: SpecialDay[]
  today: ISODate
}) {
  const byDate = new Map<ISODate, SpecialDay[]>()
  for (const d of special) byDate.set(d.date, [...(byDate.get(d.date) ?? []), d])

  return (
    <table className="w-full shrink-0 table-fixed border-separate border-spacing-y-1.5 text-center @max-[27rem]/page:border-spacing-y-1">
      <caption className="sr-only">{monthName(month)}</caption>
      <thead>
        <tr>
          {WEEKDAYS.map((w, i) => (
            <th
              key={w}
              scope="col"
              abbr={FULL_WEEKDAY[i]}
              className="py-1.5 font-sans text-xs font-semibold text-muted @max-[27rem]/page:py-1 @max-[27rem]/page:text-sm"
            >
              {w}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthGrid(month).map((week, wi) => (
          <tr key={wi}>
            {week.map((date, di) => {
              if (!date) return <td key={di} />
              const days = byDate.get(date) ?? []
              const poya = days.some((d) => d.kind === 'poya')
              const holiday = days.some((d) => d.kind === 'holiday')
              const isToday = date === today
              const ring = isToday ? 'border-ink' : holiday ? 'border-gratitude' : 'border-transparent'
              const label = [longDate(date), isToday ? 'today' : '', ...days.map((d) => d.name)]
                .filter(Boolean)
                .join(', ')
              return (
                <td key={di} aria-current={isToday ? 'date' : undefined}>
                  <span className="sr-only">{label}</span>
                  <span
                    aria-hidden="true"
                    className={`mx-auto flex size-[46px] items-center justify-center rounded-full border-2 font-serif text-xl font-semibold @max-[27rem]/page:size-10 @max-[27rem]/page:text-lg @max-sm/page:size-[38px] @max-sm/page:text-[17px] ${ring} ${poya ? 'bg-poya-fill' : ''} ${holiday && isToday ? 'outline-2 outline-offset-1 outline-gratitude' : ''}`}
                    title={days.map((d) => d.name).join(' · ') || undefined}
                  >
                    {Number(date.slice(8))}
                  </span>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
