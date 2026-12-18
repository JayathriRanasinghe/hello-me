import type { ISODate, ISOMonth } from '@/data/models'

/**
 * Printed page numbers for the whole book, in one place so every section and
 * the table of contents agree. A year's book is laid out as:
 *
 *   1 cover · 2–3 bookplate & contents · 4–5 vision board · 6–7 letters
 *   8… one spread per day (1 January = 8–9)
 *   then one spread per month of good things, then one per month of calendar
 */
export interface Spread {
  left: number
  right: number
}

const spread = (left: number): Spread => ({ left, right: left + 1 })

export const CONTENTS_PAGE = 3
export const VISION_PAGES = spread(4)
export const LETTERS_PAGES = spread(6)

function daysInYear(year: number): number {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000
}

/** 1 for 1 January, 365 (or 366) for 31 December. */
export function dayOfYear(date: ISODate): number {
  const [y, m, d] = date.split('-').map(Number)
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86_400_000) + 1
}

export function dayPages(date: ISODate): Spread {
  return spread(2 * dayOfYear(date) + 6)
}

function afterDays(year: number): number {
  return 2 * daysInYear(year) + 8
}

export function goodThingsPages(month: ISOMonth): Spread {
  const [y, m] = month.split('-').map(Number)
  return spread(afterDays(y) + 2 * (m - 1))
}

export function calendarPages(month: ISOMonth): Spread {
  const [y, m] = month.split('-').map(Number)
  return spread(afterDays(y) + 24 + 2 * (m - 1))
}
