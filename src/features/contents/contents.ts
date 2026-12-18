import { paths } from '@/app/paths'
import type { ISODate } from '@/data/models'
import { monthOf } from '@/lib/dates'
import { LETTERS_PAGES, VISION_PAGES, calendarPages, dayPages, goodThingsPages } from '@/lib/pageNumbers'

export interface ContentsEntry {
  label: string
  path: string
  page: number
}

/** The table of contents. Page numbers follow the book order (see src/app/router.tsx). */
export function contentsEntries(date: ISODate): ContentsEntry[] {
  const year = Number(date.slice(0, 4))
  const month = monthOf(date)
  return [
    { label: 'Vision board', path: paths.vision(year), page: VISION_PAGES.left },
    { label: 'Letters', path: paths.letters, page: LETTERS_PAGES.left },
    { label: 'Daily pages', path: paths.today, page: dayPages(`${year}-01-01`).left },
    { label: 'Good things', path: paths.goodThings(month), page: goodThingsPages(month).left },
    { label: 'Poya & days', path: paths.calendar(month), page: calendarPages(month).left },
  ]
}
