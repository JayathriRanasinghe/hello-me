import type { ReactNode } from 'react'
import { useNarrowBook } from './useNarrowBook'

/** paper = plain cream page; cloth = sage linen (inside cover). Ruled lines are a class features add to a text block: `ruled`. */
export type PageVariant = 'paper' | 'cloth'

export interface PageProps {
  children: ReactNode
  /** Printed page number in the footer, e.g. 8. */
  number?: number | string
  variant?: PageVariant
  /** Accessible name of the page, e.g. "Diary, Friday 18 December 2026". */
  label?: string
}

/**
 * One page: 560×720 on wide screens; in notepad mode (under 900px) a fluid, real-size page,
 * 296–560px wide (viewport minus a 12px desk margin each side) and usually 400–860px tall, with smaller padding (22px sides, 28px top under
 * the binding, 20px bottom). Content goes in a flex column that fills the page; anything taller is
 * clipped, so features must fit or scroll internally (give the scrolling child `min-h-0 overflow-auto`).
 * Adapt to the width with container queries on `@container/page`.
 */
export function Page({ children, number, variant = 'paper', label }: PageProps) {
  const cloth = variant === 'cloth'
  const notepad = useNarrowBook()
  return (
    <section
      aria-label={label}
      className={`@container/page relative flex h-full w-full flex-col overflow-hidden ${
        notepad ? 'px-[22px] pt-[28px] pb-[20px]' : 'px-[60px] pt-[52px] pb-[48px]'
      } ${cloth ? 'book-cloth text-forest' : 'book-paper text-ink'}`}
    >
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      {number !== undefined && (
        <footer
          className={`text-center font-serif ${notepad ? 'mt-2 text-[13px]' : 'mt-3 text-[15px]'} ${cloth ? 'text-forest' : 'text-muted'}`}
        >
          <span aria-hidden="true">— {number} —</span>
          <span className="sr-only">Page {number}</span>
        </footer>
      )}
    </section>
  )
}
