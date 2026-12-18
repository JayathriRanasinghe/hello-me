import type { BookNav } from './navigation'

const buttonClass =
  'h-11 shrink-0 rounded-full border border-desk-text/35 px-4 text-sm font-medium text-desk-text transition-colors hover:bg-desk-text/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-text disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent sm:px-5'

/** "← Previous page · where you are · Next page →" under the book. */
export function PageControls({ nav, where }: { nav: BookNav; where: string }) {
  return (
    <div className="flex w-full max-w-[720px] items-center justify-center gap-3 sm:gap-6">
      <button type="button" className={buttonClass} onClick={nav.prev} disabled={!nav.canPrev}>
        <span aria-hidden="true">←</span> Previous<span className="max-sm:sr-only"> page</span>
      </button>
      <p
        aria-live="polite"
        className="min-w-0 flex-1 truncate text-center font-serif text-base text-desk-muted italic sm:min-w-[220px] sm:flex-none sm:text-xl"
      >
        {where}
      </p>
      <button type="button" className={buttonClass} onClick={nav.next} disabled={!nav.canNext}>
        Next<span className="max-sm:sr-only"> page</span> <span aria-hidden="true">→</span>
      </button>
    </div>
  )
}
