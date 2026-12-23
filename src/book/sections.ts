import { paths } from '@/app/paths'
import type { ISODate } from '@/data/models'
import { monthOf } from '@/lib/dates'
import type { BookPlace } from './navigation'

export type Section = BookPlace['section']

/** A section of the book you can jump to: a side tab on desktop, a bottom-bar button in notepad mode. */
export interface SectionTab {
  /** Full name, used on the desktop side tabs. */
  label: string
  /** Short name for the notepad bottom bar. */
  shortLabel: string
  icon: 'vision' | 'letters' | 'today' | 'good-things' | 'poya'
  to: string
  sections: Section[]
  /** Pastel fill class of the tab. */
  fill: string
}

export function sectionTabs(todayDate: ISODate): SectionTab[] {
  const month = monthOf(todayDate)
  return [
    {
      label: 'Vision board',
      shortLabel: 'Vision',
      icon: 'vision',
      to: paths.vision(Number(todayDate.slice(0, 4))),
      sections: ['vision'],
      fill: 'bg-tab-vision',
    },
    {
      label: 'Letters',
      shortLabel: 'Letters',
      icon: 'letters',
      to: paths.letters,
      sections: ['letters'],
      fill: 'bg-tab-letters',
    },
    {
      label: 'Daily pages',
      shortLabel: 'Today',
      icon: 'today',
      to: '/today',
      sections: ['day'],
      fill: 'bg-tab-diary',
    },
    {
      label: 'Good things',
      shortLabel: 'Good things',
      icon: 'good-things',
      to: paths.goodThings(month),
      sections: ['good-things'],
      fill: 'bg-tab-gratitude',
    },
    {
      label: 'Holidays',
      shortLabel: 'Holidays',
      icon: 'poya',
      to: paths.calendar(month),
      sections: ['calendar'],
      fill: 'bg-tab-calendar',
    },
  ]
}
