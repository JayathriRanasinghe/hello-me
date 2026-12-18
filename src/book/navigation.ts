import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { paths } from '@/app/paths'
import type { ISODate, ISOMonth } from '@/data/models'
import { addDays, addMonths, isValidDate, isValidMonth, monthOf, today, weekdayName } from '@/lib/dates'
import { useBookStore, type TurnRequest } from './store'
import { prefersReducedMotion, useNarrowBook } from './useNarrowBook'

export interface BookNav {
  /** Turn to the next spread (with the page-flip animation). */
  next: () => void
  prev: () => void
  /** Turn to any path in the book; flips forward or back depending on order. */
  goTo: (path: string) => void
  canNext: boolean
  canPrev: boolean
}

/** Where a pathname sits in the book. */
export type BookPlace =
  | { section: 'cover' }
  | { section: 'contents' }
  | { section: 'vision'; year: number }
  | { section: 'letters' }
  | { section: 'day'; date: ISODate }
  | { section: 'good-things'; month: ISOMonth }
  | { section: 'calendar'; month: ISOMonth }

/** Book order of the sections, front to back. */
const SECTION_RANK: Record<BookPlace['section'], number> = {
  cover: 0,
  contents: 1,
  vision: 2,
  letters: 3,
  day: 4,
  'good-things': 5,
  calendar: 6,
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function trimSlash(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname
}

/** Parses a pathname into its place in the book; '/today' means today's day page. Unknown → null. */
export function parseBookPath(pathname: string, todayDate: ISODate): BookPlace | null {
  const p = trimSlash(pathname)
  if (p === '/') return { section: 'cover' }
  if (p === paths.contents) return { section: 'contents' }
  if (p === paths.letters) return { section: 'letters' }
  if (p === '/today') return { section: 'day', date: todayDate }
  const m = /^\/(vision|day|good-things|calendar)\/([^/]+)$/.exec(p)
  if (!m) return null
  const [, kind, value] = m
  if (kind === 'vision') return /^\d{4}$/.test(value) ? { section: 'vision', year: Number(value) } : null
  if (kind === 'day') return isValidDate(value) ? { section: 'day', date: value } : null
  if (!isValidMonth(value)) return null
  return kind === 'good-things'
    ? { section: 'good-things', month: value }
    : { section: 'calendar', month: value }
}

function pathOf(place: BookPlace): string {
  switch (place.section) {
    case 'cover':
      return paths.cover
    case 'contents':
      return paths.contents
    case 'vision':
      return paths.vision(place.year)
    case 'letters':
      return paths.letters
    case 'day':
      return paths.day(place.date)
    case 'good-things':
      return paths.goodThings(place.month)
    case 'calendar':
      return paths.calendar(place.month)
  }
}

/** Canonical form of a book path ('/today' → '/day/<today>', no trailing slash). Unknown paths are returned as-is. */
export function canonicalPath(pathname: string, todayDate: ISODate): string {
  const place = parseBookPath(pathname, todayDate)
  return place ? pathOf(place) : pathname
}

function lastDayOf(month: ISOMonth): ISODate {
  return addDays(`${addMonths(month, 1)}-01`, -1)
}

function yearOf(date: ISODate): number {
  return Number(date.slice(0, 4))
}

/** The pages before and after `pathname` in book order. Pure. */
export function neighbors(pathname: string, todayDate: ISODate): { prev?: string; next?: string } {
  const place = parseBookPath(pathname, todayDate)
  if (!place) return {}
  const thisYear = yearOf(todayDate)
  switch (place.section) {
    case 'cover':
      return { next: paths.contents }
    case 'contents':
      return { prev: paths.cover, next: paths.vision(thisYear) }
    case 'vision':
      return { prev: paths.contents, next: paths.letters }
    case 'letters':
      return { prev: paths.vision(thisYear), next: paths.day(todayDate) }
    case 'day': {
      const d = place.date
      const prev = d.slice(5) === '01-01' ? paths.letters : paths.day(addDays(d, -1))
      const next = d < todayDate ? paths.day(addDays(d, 1)) : paths.goodThings(monthOf(d))
      return { prev, next }
    }
    case 'good-things': {
      const m = place.month
      const lastDay = m === monthOf(todayDate) ? todayDate : lastDayOf(m)
      return { prev: paths.day(lastDay), next: paths.calendar(m) }
    }
    case 'calendar':
      return { prev: paths.goodThings(place.month) }
  }
}

function compare<T extends string | number>(a: T, b: T): -1 | 0 | 1 {
  return a < b ? -1 : a > b ? 1 : 0
}

/** -1 if `a` comes before `b` in the book, 1 if after, 0 if same place or either is unknown. Pure. */
export function order(a: string, b: string, todayDate: ISODate): -1 | 0 | 1 {
  const pa = parseBookPath(a, todayDate)
  const pb = parseBookPath(b, todayDate)
  if (!pa || !pb) return 0
  if (pa.section !== pb.section) return compare(SECTION_RANK[pa.section], SECTION_RANK[pb.section])
  if (pa.section === 'day' && pb.section === 'day') return compare(pa.date, pb.date)
  if (pa.section === 'vision' && pb.section === 'vision') return compare(pa.year, pb.year)
  if (
    (pa.section === 'good-things' || pa.section === 'calendar') &&
    (pb.section === 'good-things' || pb.section === 'calendar')
  ) {
    return compare(pa.month, pb.month)
  }
  return 0
}

function monthLabel(month: ISOMonth, todayDate: ISODate): string {
  const [y, m] = month.split('-').map(Number)
  const name = MONTHS_LONG[m - 1]
  return y === yearOf(todayDate) ? name : `${name} ${y}`
}

/** Short human label for where the reader is, e.g. "Friday 18 Dec · today". Pure. */
export function locationLabel(pathname: string, todayDate: ISODate): string {
  const place = parseBookPath(pathname, todayDate)
  if (!place) return ''
  switch (place.section) {
    case 'cover':
      return 'Cover'
    case 'contents':
      return 'Contents'
    case 'vision':
      return place.year === yearOf(todayDate) ? 'Vision board' : `Vision board ${place.year}`
    case 'letters':
      return 'Letters'
    case 'day': {
      const d = place.date
      const [y, m, day] = d.split('-').map(Number)
      const year = y === yearOf(todayDate) ? '' : ` ${y}`
      const suffix = d === todayDate ? ' · today' : ''
      return `${weekdayName(d)} ${day} ${MONTHS_SHORT[m - 1]}${year}${suffix}`
    }
    case 'good-things':
      return `Good things · ${monthLabel(place.month, todayDate)}`
    case 'calendar':
      return `Poya & days · ${monthLabel(place.month, todayDate)}`
  }
}

/** Runs a turn now, without animation. Used for reduced motion and at the midpoint of an animated turn. */
export function applyTurn(turn: TurnRequest, navigate: (to: string) => void): void {
  if (turn.to) navigate(turn.to)
  else if (turn.half) useBookStore.getState().setHalf(turn.half)
}

export function useBookNav(): BookNav {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const narrow = useNarrowBook()
  const half = useBookStore((s) => s.half)

  const todayDate = today()
  const current = canonicalPath(pathname, todayDate)
  const place = parseBookPath(pathname, todayDate)
  const { prev: prevPath, next: nextPath } = neighbors(pathname, todayDate)
  // On narrow screens an open spread is read in two halves.
  const split = narrow && place !== null && place.section !== 'cover'

  const turn = useCallback(
    (request: TurnRequest) => {
      if (useBookStore.getState().turn) return
      if (prefersReducedMotion()) applyTurn(request, (to) => void navigate(to))
      else useBookStore.getState().startTurn(request)
    },
    [navigate],
  )

  const goTo = useCallback(
    (path: string) => {
      const target = canonicalPath(path, today())
      if (target === current) return
      const dir = order(current, target, today()) > 0 ? 'prev' : 'next'
      turn({ dir, cover: current === paths.cover || target === paths.cover, to: target })
    },
    [current, turn],
  )

  const next = useCallback(() => {
    if (split && half === 'left') turn({ dir: 'next', cover: false, half: 'right' })
    else if (nextPath) goTo(nextPath)
  }, [split, half, nextPath, goTo, turn])

  const prev = useCallback(() => {
    if (split && half === 'right') turn({ dir: 'prev', cover: false, half: 'left' })
    else if (prevPath) goTo(prevPath)
  }, [split, half, prevPath, goTo, turn])

  return {
    next,
    prev,
    goTo,
    canNext: (split && half === 'left') || nextPath !== undefined,
    canPrev: (split && half === 'right') || prevPath !== undefined,
  }
}
