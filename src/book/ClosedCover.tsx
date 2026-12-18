import type { ReactNode } from 'react'
import { PAGE_H, PAGE_W } from './layout'
import { useNarrowBook } from './useNarrowBook'

/**
 * The closed book: one cover-sized panel where the right page would be (560×720).
 * In notepad mode it fills the notepad page box at its real, fluid size; the child should fill
 * it (`h-full w-full`). The shell draws the rings over its top ~28px.
 */
export function ClosedCover({ children }: { children: ReactNode }) {
  const narrow = useNarrowBook()
  if (narrow) {
    return (
      <section
        aria-label="Cover"
        className="notepad-sheet book-cloth absolute inset-0 overflow-hidden text-forest"
      >
        {children}
      </section>
    )
  }
  return (
    <section
      aria-label="Cover"
      className="book-cloth absolute top-0 overflow-hidden rounded-[6px_22px_22px_6px] text-forest shadow-[0_30px_70px_rgba(0,0,0,0.5)]"
      style={{ left: PAGE_W, width: PAGE_W, height: PAGE_H }}
    >
      {children}
    </section>
  )
}
