import type { ISODate, Letter } from '@/data/models'
import { addDays, isValidDate } from '@/lib/dates'

function utcDay(date: ISODate): number {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86_400_000
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysUntil(from: ISODate, to: ISODate): number {
  return Math.round(utcDay(to) - utcDay(from))
}

/** "1 day to go", "12 days to go" */
export function daysToGoLabel(n: number): string {
  return n === 1 ? 'day to go' : 'days to go'
}

/** Letters to my past self, newest writtenOn first (ties: newest edit first). */
export function pastLetters(letters: readonly Letter[]): Letter[] {
  return letters
    .filter((l) => l.kind === 'past' && !l.deleted)
    .sort((a, b) => b.writtenOn.localeCompare(a.writtenOn) || b.updatedAt.localeCompare(a.updatedAt))
}

/**
 * Splits letters to my future self:
 *  - sealed: opensOn after today, soonest first (sealed[0] is the next to open)
 *  - openable: opensOn on or before today, most recently opened first
 */
export function partitionFuture(
  letters: readonly Letter[],
  today: ISODate,
): { sealed: Letter[]; openable: Letter[] } {
  const future = letters.filter((l) => l.kind === 'future' && !l.deleted && l.opensOn)
  const sealed = future
    .filter((l) => (l.opensOn as ISODate) > today)
    .sort((a, b) => (a.opensOn as ISODate).localeCompare(b.opensOn as ISODate))
  const openable = future
    .filter((l) => (l.opensOn as ISODate) <= today)
    .sort((a, b) => (b.opensOn as ISODate).localeCompare(a.opensOn as ISODate))
  return { sealed, openable }
}

/** A future letter may not be read before it opens. */
export function isSealed(letter: Letter, today: ISODate): boolean {
  return letter.kind === 'future' && !!letter.opensOn && letter.opensOn > today
}

/** Earliest allowed opening date for a new letter: tomorrow. */
export function minOpensOn(today: ISODate): ISODate {
  return addDays(today, 1)
}

/** Default opening date: the same day next year (29 Feb → 28 Feb). */
export function defaultOpensOn(today: ISODate): ISODate {
  const year = Number(today.slice(0, 4)) + 1
  const next = `${year}${today.slice(4)}`
  return isValidDate(next) ? next : `${year}-02-28`
}

export function isValidOpensOn(date: string, today: ISODate): boolean {
  return isValidDate(date) && date >= minOpensOn(today)
}

/** "To me, in 2027" */
export function futureTitle(opensOn: ISODate): string {
  return `To me, in ${opensOn.slice(0, 4)}`
}
