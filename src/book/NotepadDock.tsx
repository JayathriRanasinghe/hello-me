import type { MouseEvent } from 'react'
import { Link } from 'react-router'
import { today } from '@/lib/dates'
import type { BookNav } from './navigation'
import { sectionTabs, type Section, type SectionTab } from './sections'

const turnClass =
  'notepad-turn flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-desk-text transition-colors hover:bg-desk-text/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-text disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent'

interface NotepadDockProps {
  nav: BookNav
  where: string
  /** Section of the current page, or null for unknown paths. */
  section: Section | null
}

/**
 * Notepad mode's bottom bar: "↑ Previous · where you are · Next ↓" over five section buttons.
 * On short (landscape) screens it folds into one row: previous, sections, next.
 */
export function NotepadDock({ nav, where, section }: NotepadDockProps) {
  const follow = (to: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    nav.goTo(to)
  }

  return (
    <div className="notepad-dock shrink-0 border-t border-desk-text/10 bg-[#1f2420]">
      <div className="notepad-controls flex h-11 items-center gap-1 px-2">
        <button
          type="button"
          aria-label="Previous page"
          className={`${turnClass} notepad-prev`}
          onClick={nav.prev}
          disabled={!nav.canPrev}
        >
          <ArrowIcon up />
          <span className="notepad-turn-text">Previous</span>
        </button>
        <p
          aria-live="polite"
          className="notepad-where min-w-0 flex-1 truncate text-center font-serif text-[15px] text-desk-muted italic"
        >
          {where}
        </p>
        <button
          type="button"
          aria-label="Next page"
          className={`${turnClass} notepad-next`}
          onClick={nav.next}
          disabled={!nav.canNext}
        >
          <span className="notepad-turn-text">Next</span>
          <ArrowIcon />
        </button>
      </div>
      <nav aria-label="Sections" className="notepad-tabs min-w-0">
        <ul className="grid grid-cols-5 gap-0.5 px-1">
          {sectionTabs(today()).map((tab) => {
            const active = section !== null && tab.sections.includes(section)
            return (
              <li key={tab.label} className="min-w-0">
                <Link
                  to={tab.to}
                  onClick={follow(tab.to)}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 text-[11px] leading-tight font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-desk-text ${
                    active ? 'text-desk-text' : 'text-desk-muted hover:text-desk-text'
                  }`}
                >
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                      active ? `${tab.fill} text-ink` : ''
                    }`}
                  >
                    <SectionIcon icon={tab.icon} />
                  </span>
                  <span className="max-w-full truncate">{tab.shortLabel}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

function ArrowIcon({ up = false }: { up?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {up ? <path d="M12 19V5M6 11l6-6 6 6" /> : <path d="M12 5v14M6 13l6 6 6-6" />}
    </svg>
  )
}

const ICON_PATHS: Record<SectionTab['icon'], string[]> = {
  // A star: hopes for the year.
  vision: ['M12 3.5l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.1l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7Z'],
  letters: ['M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z', 'M3.5 7l8.5 6 8.5-6'],
  // An open book.
  today: ['M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z', 'M12 6.5v13'],
  'good-things': ['M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6Z'],
  // A full moon with its glow.
  poya: [
    'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z',
    'M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1',
  ],
}

function SectionIcon({ icon }: { icon: SectionTab['icon'] }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[icon].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
