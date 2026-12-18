import { Navigate, useNavigate, useParams } from 'react-router'
import { Page, Spread } from '@/book'
import { paths } from '@/app/paths'
import { settingsRepo, useSettings, type ISOMonth } from '@/data'
import { addMonths, isValidMonth, monthName, monthOf, today } from '@/lib/dates'
import { DaysToRemember } from './DaysToRemember'
import { MonthGrid } from './MonthGrid'
import { daysOfMonth } from './holidays'
import { calendarPages } from '@/lib/pageNumbers'

/** "/calendar/:month" — Poya days and public holidays. */
export function CalendarRoute() {
  const { month } = useParams()
  if (!month || !isValidMonth(month)) return <Navigate to={paths.calendar(monthOf(today()))} replace />
  return <CalendarSpread month={month} />
}

function CalendarSpread({ month }: { month: ISOMonth }) {
  const navigate = useNavigate()
  const settings = useSettings()
  const special = daysOfMonth(month)
  const now = today()

  const go = (n: number) => navigate(paths.calendar(addMonths(month, n)), { replace: true })
  const navButton =
    'flex size-11 cursor-pointer items-center justify-center rounded-full border border-[#b7a47e] bg-transparent text-ink hover:bg-cream/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

  return (
    <Spread
      left={
        <Page number={calendarPages(month).left} label={`Poya and days, ${monthName(month)}`}>
          <div className="flex h-full flex-col gap-[18px] text-ink @max-[27rem]/page:-mx-1 @max-[27rem]/page:gap-3 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:px-1">
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-serif text-[38px] leading-tight font-semibold text-calendar @max-[27rem]/page:text-[30px]">
                  Poya &amp; days
                </h2>
                <p className="font-serif text-[22px] text-muted italic @max-[27rem]/page:text-[20px]">
                  {monthName(month)}
                </p>
              </div>
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous month"
                  className={navButton}
                >
                  <Chevron dir="left" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Next month" className={navButton}>
                  <Chevron dir="right" />
                </button>
              </div>
            </header>
            <MonthGrid month={month} special={special ?? []} today={now} />
            <Legend />
          </div>
        </Page>
      }
      right={
        <Page number={calendarPages(month).right} label="Days to remember">
          <DaysToRemember
            month={month}
            special={special}
            reminders={settings?.poyaReminders}
            onToggleReminders={() => {
              if (!settings) return
              settingsRepo
                .update({ poyaReminders: !settings.poyaReminders })
                .catch((err: unknown) => console.error('Could not change the reminder setting', err))
            }}
          />
        </Page>
      }
    />
  )
}

function Legend() {
  return (
    <ul
      aria-label="Legend"
      className="flex flex-wrap gap-x-[22px] gap-y-1 font-sans text-[13px] text-muted @max-[27rem]/page:text-sm"
    >
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3.5 rounded-full bg-poya-fill" />
        Poya
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3.5 rounded-full border-2 border-gratitude" />
        Holiday
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3.5 rounded-full border-2 border-ink" />
        Today
      </li>
    </ul>
  )
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={dir === 'left' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
    </svg>
  )
}
