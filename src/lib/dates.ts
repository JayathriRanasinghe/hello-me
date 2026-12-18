import type { ISODate, ISOMonth, ISOTimestamp } from '@/data/models'

/** The app keeps dates in Sri Lanka time (UTC+05:30, no daylight saving). */
export const TIME_ZONE = 'Asia/Colombo'

function parts(d: Date): { y: string; m: string; day: string } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]))
  return { y: p.year, m: p.month, day: p.day }
}

/** Today's date in Sri Lanka, 'YYYY-MM-DD'. */
export function today(now: Date = new Date()): ISODate {
  const { y, m, day } = parts(now)
  return `${y}-${m}-${day}`
}

export function monthOf(date: ISODate): ISOMonth {
  return date.slice(0, 7)
}

/** Adds whole days to a date (calendar arithmetic, no time zone effects). */
export function addDays(date: ISODate, n: number): ISODate {
  const [y, m, d] = date.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

export function addMonths(month: ISOMonth, n: number): ISOMonth {
  const [y, m] = month.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1 + n, 1))
  return t.toISOString().slice(0, 7)
}

/** Current instant as an ISO timestamp with the +05:30 offset. */
export function nowStamp(now: Date = new Date()): ISOTimestamp {
  const shifted = new Date(now.getTime() + 330 * 60_000)
  return shifted.toISOString().replace('Z', '+05:30')
}

/** e.g. "Friday" */
export function weekdayName(date: ISODate): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })
}

/** e.g. "18 December 2026" */
export function longDate(date: ISODate): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** e.g. "December 2026" */
export function monthName(month: ISOMonth): string {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function isValidDate(s: string): s is ISODate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  return addDays(s, 0) === s
}

export function isValidMonth(s: string): s is ISOMonth {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s)
}
