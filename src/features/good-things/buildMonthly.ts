import { goodThingsPages } from '@/lib/pageNumbers'
import type { DayPage, ISODate, ISOMonth } from '@/data'

export interface GoodThing {
  date: ISODate
  text: string
}

export interface MonthlySummary {
  /** Non-empty grateful items, in date order (then in the order written). */
  goodThings: GoodThing[]
  count: number
  /** The person thanked most often this month, as last written. */
  mostThanked: string | null
  brightestDay: ISODate | null
  /** Days with anything written on them. */
  daysWritten: number
  /** Days of the month so far (the whole month if it is over, 0 if it has not begun). */
  daysElapsed: number
}

export function daysInMonth(month: ISOMonth): number {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/**
 * "Amma, for the kiribath" → "Amma"; "Kasun for fixing the bug" → "Kasun".
 * Returns '' when nothing name-like is left.
 */
export function thankedName(thankYou: string): string {
  const head = thankYou.split(/,|\bfor\b/i)[0] ?? ''
  return head
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—:;.!?'"]+|[\s\-–—:;.!?'"]+$/g, '')
    .trim()
}

function goodCount(day: DayPage): number {
  return day.grateful.filter((g) => g.trim() !== '').length
}

function hasWriting(day: DayPage): boolean {
  return (
    day.entry.trim() !== '' ||
    day.mood !== null ||
    day.weather.trim() !== '' ||
    day.place.trim() !== '' ||
    goodCount(day) > 0 ||
    day.thankYou.trim() !== '' ||
    day.answer.trim() !== '' ||
    day.tags.length > 0
  )
}

function mostThankedOf(days: DayPage[]): string | null {
  // key → { count, latest date, display name as last written }
  const tally = new Map<string, { count: number; latest: ISODate; name: string }>()
  for (const day of days) {
    const name = thankedName(day.thankYou)
    if (!name) continue
    const key = name.toLowerCase()
    const prev = tally.get(key)
    if (!prev) tally.set(key, { count: 1, latest: day.date, name })
    else {
      prev.count += 1
      if (day.date >= prev.latest) {
        prev.latest = day.date
        prev.name = name
      }
    }
  }
  let best: { count: number; latest: ISODate; name: string } | null = null
  for (const t of tally.values()) {
    if (!best || t.count > best.count || (t.count === best.count && t.latest > best.latest)) best = t
  }
  return best?.name ?? null
}

function brightestOf(days: DayPage[]): ISODate | null {
  let best: DayPage | null = null
  const better = (a: DayPage, b: DayPage) => {
    const ma = a.mood ?? 0
    const mb = b.mood ?? 0
    if (ma !== mb) return ma > mb
    const ga = goodCount(a)
    const gb = goodCount(b)
    if (ga !== gb) return ga > gb
    return a.date > b.date
  }
  for (const day of days) {
    if (day.mood === null && goodCount(day) === 0) continue
    if (!best || better(day, best)) best = day
  }
  return best?.date ?? null
}

/** The end-of-month summary behind the gratitude jar. Pure: give it the month's pages and today's date. */
export function buildMonthly(month: ISOMonth, days: DayPage[], todayDate: ISODate): MonthlySummary {
  const inMonth = days
    .filter((d) => !d.deleted && d.date.slice(0, 7) === month && d.date <= todayDate)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))

  const goodThings: GoodThing[] = []
  for (const day of inMonth) {
    for (const g of day.grateful) {
      const text = g.trim()
      if (text) goodThings.push({ date: day.date, text })
    }
  }

  const currentMonth = todayDate.slice(0, 7)
  const daysElapsed =
    month < currentMonth ? daysInMonth(month) : month === currentMonth ? Number(todayDate.slice(8, 10)) : 0

  return {
    goodThings,
    count: goodThings.length,
    mostThanked: mostThankedOf(inMonth),
    brightestDay: brightestOf(inMonth),
    daysWritten: inMonth.filter(hasWriting).length,
    daysElapsed,
  }
}

/**
 * Index of a random good thing to unfold, avoiding the previous pick when
 * there is more than one to choose from. Returns null for an empty jar.
 */
export function pickMemory(
  count: number,
  previous: number | null,
  random: () => number = Math.random,
): number | null {
  if (count <= 0) return null
  if (count === 1) return 0
  if (previous === null || previous < 0 || previous >= count) return Math.floor(random() * count)
  // Choose among the other count-1 items.
  const i = Math.floor(random() * (count - 1))
  return i >= previous ? i + 1 : i
}

/** Number of folded notes to draw in the jar: one per ~5 good things, at least one if any, capped. */
export function jarNotes(count: number, cap = 12): number {
  if (count <= 0) return 0
  return Math.min(cap, Math.max(1, Math.round(count / 5)))
}

/** Printed page numbers of a month's good-things spread: straight after the last day page of the year. */
export function goodThingsPageNumbers(month: ISOMonth): { left: number; right: number } {
  return goodThingsPages(month)
}

/** "6 December" */
export function dayAndMonth(date: ISODate): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
}
