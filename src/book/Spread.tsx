import type { ReactNode } from 'react'
import { PAGE_H, PAGE_W, MIN_TARGET } from './layout'
import { useBookNav } from './navigation'
import { useBookStore } from './store'
import { useNarrowBook } from './useNarrowBook'

export interface SpreadProps {
  left: ReactNode
  right: ReactNode
}

/**
 * An open two-page spread. On narrow screens (notepad mode) it is two notepad pages read one
 * after the other: the left page, then the right page.
 */
export function Spread({ left, right }: SpreadProps) {
  const narrow = useNarrowBook()
  return narrow ? <NotepadSpread left={left} right={right} /> : <BookSpread left={left} right={right} />
}

function BookSpread({ left, right }: SpreadProps) {
  const scale = useBookStore((s) => s.scale)
  const nav = useBookNav()
  // The folded corner stays a comfortable touch target however small the book is drawn.
  const curl = Math.max(56, Math.ceil(MIN_TARGET / scale))

  return (
    <div className="absolute top-0 left-0" style={{ width: PAGE_W * 2, height: PAGE_H }}>
      <div aria-hidden="true" className="absolute inset-0 rounded-lg shadow-[0_34px_80px_rgba(0,0,0,0.55)]" />

      <div
        className="book-edges-left absolute top-0 left-0 overflow-hidden rounded-l-lg"
        style={{ width: PAGE_W, height: PAGE_H }}
      >
        {left}
      </div>
      <div
        className="book-edges-right absolute top-0 overflow-hidden rounded-r-lg"
        style={{ left: PAGE_W, width: PAGE_W, height: PAGE_H }}
      >
        {right}
      </div>

      <div
        aria-hidden="true"
        className="book-spine pointer-events-none absolute top-0 h-full w-20"
        style={{ left: PAGE_W - 40 }}
      />

      <div
        aria-hidden="true"
        className="book-ribbon absolute h-[76px] w-[22px]"
        style={{ top: PAGE_H - 20, left: PAGE_W + 40 }}
      />

      {nav.canPrev && (
        <button
          type="button"
          aria-label="Previous page"
          onClick={nav.prev}
          className="book-curl book-curl-start absolute bottom-0 left-0 z-20"
          style={{ width: curl, height: curl }}
        />
      )}
      {nav.canNext && (
        <button
          type="button"
          aria-label="Next page"
          onClick={nav.next}
          className="book-curl absolute right-0 bottom-0 z-20"
          style={{ width: curl, height: curl }}
        />
      )}
    </div>
  )
}

/** Notepad mode: one real-size page filling the notepad; the shell draws the binding and stack. */
function NotepadSpread({ left, right }: SpreadProps) {
  const half = useBookStore((s) => s.half)
  return (
    <div className="absolute inset-0">
      <div hidden={half !== 'left'} className="notepad-sheet absolute inset-0 overflow-hidden">
        {left}
      </div>
      <div hidden={half !== 'right'} className="notepad-sheet absolute inset-0 overflow-hidden">
        {right}
      </div>
      <div aria-hidden="true" className="book-ribbon notepad-ribbon pointer-events-none absolute z-20" />
    </div>
  )
}
