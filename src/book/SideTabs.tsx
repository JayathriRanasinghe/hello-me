import type { MouseEvent } from 'react'
import { Link } from 'react-router'
import { today } from '@/lib/dates'
import { sectionTabs, type Section } from './sections'

interface SideTabsProps {
  /** Section of the current page, or null for unknown paths. */
  section: Section | null
  scale: number
  onGo: (path: string) => void
}

/** Vertical section tabs sticking out of the right edge of the book. Sized in real px so they stay tappable. */
export function SideTabs({ section, scale, onGo }: SideTabsProps) {
  // Everything scales with the book so the five tabs always fit beside a page (about 640px of its 720 at scale 1).
  const minHeight = Math.round(96 * scale)
  const fontSize = Math.max(Math.round(16 * scale), 12)
  // Breathing room so labels never touch the tab's ends or sides.
  const padBlock = Math.max(Math.round(12 * scale), 6)
  const padInline = Math.max(Math.round(10 * scale), 8)
  const gap = Math.max(Math.round(6 * scale), 3)

  const follow = (to: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onGo(to)
  }

  return (
    <nav aria-label="Sections" style={{ paddingTop: Math.round(40 * scale) }}>
      <ul className="flex flex-col" style={{ gap }}>
        {sectionTabs(today()).map((tab) => {
          const active = section !== null && tab.sections.includes(section)
          return (
            <li key={tab.label}>
              <Link
                to={tab.to}
                onClick={follow(tab.to)}
                aria-current={active ? 'page' : undefined}
                className={`${tab.fill} flex items-center justify-center rounded-r-[10px] font-serif font-bold text-ink shadow-[3px_3px_8px_rgba(0,0,0,0.25)] transition-[width] duration-200 [writing-mode:vertical-rl] hover:brightness-105 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-desk-text`}
                style={{
                  width: active ? 58 : 44,
                  minHeight,
                  fontSize,
                  lineHeight: 1,
                  padding: `${padBlock}px ${padInline}px`,
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
