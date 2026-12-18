import type { ISODate, ISOMonth } from '@/data/models'
import { addDays, addMonths } from '@/lib/dates'

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

/** 0 = Sunday … 6 = Saturday, derived from the date itself. */
export function weekdayIndex(date: ISODate): number {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export function daysInMonth(month: ISOMonth): number {
  const first = `${month}-01`
  const nextFirst = `${addMonths(month, 1)}-01`
  let n = 0
  for (let d = first; d < nextFirst; d = addDays(d, 1)) n++
  return n
}

/**
 * The month as weeks of 7 cells, Sunday first. Cells outside the month are
 * null, so the first week starts with as many nulls as the 1st's weekday.
 */
export function monthGrid(month: ISOMonth): (ISODate | null)[][] {
  const first = `${month}-01`
  const cells: (ISODate | null)[] = Array.from({ length: weekdayIndex(first) }, () => null)
  const n = daysInMonth(month)
  for (let i = 0; i < n; i++) cells.push(addDays(first, i))
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (ISODate | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}
