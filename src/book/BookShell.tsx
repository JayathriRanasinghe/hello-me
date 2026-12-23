import { useEffect, useEffectEvent, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { AccountMenu } from '@/auth'
import { today } from '@/lib/dates'
import { GearIcon, useSettingsPanel } from '@/settings'
import {
  FLIP_END_MS,
  FLIP_MID_MS,
  FRAME_H,
  MAX_SCALE,
  NOTEPAD_MAX_H,
  NOTEPAD_MAX_W,
  NOTEPAD_SWAP_NEXT_MS,
  NOTEPAD_SWAP_PREV_MS,
  PAGE_H,
  PAGE_W,
  TAB_COLUMN,
} from './layout'
import { applyTurn, locationLabel, order, parseBookPath, useBookNav, type BookNav } from './navigation'
import { NotepadBinding } from './NotepadBinding'
import { NotepadDock } from './NotepadDock'
import { PageControls } from './PageControls'
import { SideTabs } from './SideTabs'
import { useBookStore, type Turn } from './store'
import { classifySwipe, scrollRoom, scrollWins, type ScrollRoom } from './swipe'
import { useNarrowBook } from './useNarrowBook'
import './book.css'

const EDITABLE =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="slider"], [role="radiogroup"], [role="listbox"], [role="menu"], [role="tablist"]'

function isEditable(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(EDITABLE) !== null
}

/** Layout route: desk, header, the book (a two-page book on wide screens, a notepad on narrow ones). */
export function BookShell() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const nav = useBookNav()
  const narrow = useNarrowBook()
  const turn = useBookStore((s) => s.turn)

  // The tab title names the page; only the cover is for search engines (the rest is each person's own journal).
  useEffect(() => {
    const cover = pathname === '/'
    document.title = cover
      ? 'Hello, Me · A free diary and gratitude journal'
      : `${locationLabel(pathname, today())} · Hello, Me`
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (!robots) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      document.head.append(robots)
    }
    robots.content = cover ? 'index, follow' : 'noindex, follow'
  }, [pathname])

  // Arriving on a new page: show its left half, or its right half when turning backwards.
  const lastPath = useRef(pathname)
  useLayoutEffect(() => {
    const from = lastPath.current
    if (from === pathname) return
    lastPath.current = pathname
    useBookStore.getState().setHalf(order(from, pathname, today()) > 0 ? 'right' : 'left')
  }, [pathname])

  // Run the page turn: swap the content at the midpoint, remove the leaf at the end.
  const swap = useEffectEvent((t: Turn) => applyTurn(t, (to) => void navigate(to)))
  // Notepad leaves are blank paper: swap while one covers the page (as it lifts, or once it lands).
  const swapDelay = useEffectEvent((t: Turn) =>
    !narrow ? FLIP_MID_MS : t.dir === 'next' ? NOTEPAD_SWAP_NEXT_MS : NOTEPAD_SWAP_PREV_MS,
  )
  useEffect(() => {
    if (!turn) return
    const mid = window.setTimeout(() => swap(turn), swapDelay(turn))
    const end = window.setTimeout(() => useBookStore.getState().endTurn(turn.id), FLIP_END_MS)
    return () => {
      window.clearTimeout(mid)
      window.clearTimeout(end)
    }
  }, [turn])

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const vertical = narrow && (e.key === 'ArrowUp' || e.key === 'ArrowDown')
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && !vertical) return
    if (isEditable(e.target) || useSettingsPanel.getState().open) return
    const dir = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? 'prev' : 'next'
    // Up/Down still scroll a focused list that has room to scroll.
    if (vertical && scrollWins(dir, scrollRoom(e.target, null))) return
    e.preventDefault()
    if (dir === 'prev') nav.prev()
    else nav.next()
  })
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  const goHome = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    nav.goTo('/')
  }

  return narrow ? (
    <NotepadBook nav={nav} pathname={pathname} turn={turn} goHome={goHome} />
  ) : (
    <DesktopBook nav={nav} pathname={pathname} turn={turn} goHome={goHome} />
  )
}

interface BookViewProps {
  nav: BookNav
  pathname: string
  turn: Turn | null
  goHome: (e: MouseEvent<HTMLAnchorElement>) => void
}

/** Wide screens: the open two-page book, scaled to fit, with side tabs and a horizontal page turn. */
function DesktopBook({ nav, pathname, turn, goHome }: BookViewProps) {
  const scale = useBookStore((s) => s.scale)
  const todayDate = today()
  const place = parseBookPath(pathname, todayDate)
  const isCover = place?.section === 'cover'
  const bookWidth = PAGE_W * 2

  // Fit the book into the space between header and controls.
  const stageRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const measure = () => {
      const w = stage.clientWidth - TAB_COLUMN * 2
      const h = stage.clientHeight
      if (w <= 0 || h <= 0) return
      const s = Math.min(w / bookWidth, h / FRAME_H, MAX_SCALE)
      useBookStore.getState().setScale(Math.max(0.2, Math.floor(s * 1000) / 1000))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [bookWidth])

  const leafClass = turn
    ? `book-leaf book-leaf-${turn.dir} ${turn.cover ? 'book-cloth' : 'book-leaf-paper'}`
    : ''

  return (
    <div className="flex h-dvh flex-col items-center gap-3 overflow-hidden bg-desk px-4 py-3 font-sans text-desk-text sm:gap-6 sm:px-12 sm:py-6">
      <header className="flex h-12 w-full shrink-0 items-center justify-between gap-3">
        <Link
          to="/"
          onClick={goHome}
          className="flex min-h-11 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-desk-text sm:gap-3"
        >
          <SproutIcon />
          <span className="font-serif text-2xl font-bold tracking-[0.01em] sm:text-[28px]">Hello, Me</span>
        </Link>
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => nav.goTo('/today')}
            className="flex h-11 items-center gap-2 rounded-full bg-sage px-4 text-[15px] font-semibold text-forest hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-text sm:px-[22px]"
          >
            <PencilIcon />
            Write today
          </button>
          <SettingsButton />
          <AccountMenu />
        </div>
      </header>

      <main ref={stageRef} className="flex min-h-0 w-full flex-1 items-center justify-center">
        <div className="flex items-start">
          <div aria-hidden="true" className="shrink-0" style={{ width: TAB_COLUMN }} />
          <div className="relative shrink-0" style={{ width: bookWidth * scale, height: FRAME_H * scale }}>
            <div
              className="absolute top-0 left-0 origin-top-left"
              style={{ width: bookWidth, height: FRAME_H, transform: `scale(${scale})` }}
            >
              <div className="relative" style={{ width: bookWidth, height: PAGE_H, perspective: '2400px' }}>
                <Outlet />
                {turn && <div key={turn.id} aria-hidden="true" className={leafClass} />}
              </div>
            </div>
          </div>
          <div className="shrink-0" style={{ width: TAB_COLUMN }}>
            {!isCover && <SideTabs section={place?.section ?? null} scale={scale} onGo={nav.goTo} />}
          </div>
        </div>
      </main>

      <PageControls nav={nav} where={locationLabel(pathname, todayDate)} />
    </div>
  )
}

interface SwipeStart {
  id: number
  x: number
  y: number
  t: number
  room: ScrollRoom
}

/**
 * Narrow screens: a top-bound notepad drawn at real size (no scaling). Pages flip up over the
 * binding; swipe up for the next page, down for the previous one.
 */
function NotepadBook({ nav, pathname, turn, goHome }: BookViewProps) {
  const todayDate = today()
  const place = parseBookPath(pathname, todayDate)
  const isCover = place?.section === 'cover'

  // Nothing is scaled in notepad mode.
  useLayoutEffect(() => {
    if (useBookStore.getState().scale !== 1) useBookStore.getState().setScale(1)
  }, [])

  const swipe = useRef<SwipeStart | null>(null)
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swipe.current = null
    if (e.pointerType === 'mouse' || !e.isPrimary || isEditable(e.target)) return
    swipe.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      t: e.timeStamp,
      room: scrollRoom(e.target, e.currentTarget),
    }
  }
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current
    swipe.current = null
    if (!start || start.id !== e.pointerId) return
    const dir = classifySwipe({ dx: e.clientX - start.x, dy: e.clientY - start.y, ms: e.timeStamp - start.t })
    if (!dir || scrollWins(dir, start.room)) return
    if (dir === 'next') nav.next()
    else nav.prev()
  }

  const leafClass = turn
    ? `notepad-leaf notepad-leaf-${turn.dir} ${turn.cover ? 'book-cloth' : 'book-leaf-paper'}`
    : ''

  return (
    <div
      className={`notepad-root ${isCover ? 'notepad-root-cover' : ''} flex h-dvh flex-col overflow-hidden bg-desk font-sans text-desk-text`}
    >
      <header className="notepad-header flex shrink-0 items-center justify-between gap-2">
        <Link
          to="/"
          onClick={goHome}
          className="flex min-h-11 items-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-text"
        >
          <SproutIcon size={24} />
          <span className="font-serif text-xl font-bold tracking-[0.01em] whitespace-nowrap">Hello, Me</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Write today"
            title="Write today"
            onClick={() => nav.goTo('/today')}
            className="flex size-11 items-center justify-center rounded-full bg-sage text-forest hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-text"
          >
            <PencilIcon />
          </button>
          {isCover && <SettingsButton />}
          <AccountMenu />
        </div>
      </header>

      <main className="notepad-stage flex min-h-0 flex-1 items-center justify-center">
        <div
          className="notepad relative h-full w-full"
          style={{ maxWidth: NOTEPAD_MAX_W, maxHeight: NOTEPAD_MAX_H }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipe.current = null)}
        >
          <Outlet />
          {turn && <div key={turn.id} aria-hidden="true" className={leafClass} />}
          <NotepadBinding cover={isCover} />
        </div>
      </main>

      {!isCover && (
        <NotepadDock nav={nav} where={locationLabel(pathname, todayDate)} section={place?.section ?? null} />
      )}
    </div>
  )
}

function SproutIcon({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="text-sage"
    >
      <path d="M12 21V10" />
      <path d="M12 14c-4 0-6-2.5-6.5-6 3.5 0 6 2 6.5 6Z" />
      <path d="M12 10c0-3.5 2-6 6-6.5 0 3.5-2 6-6 6.5Z" />
    </svg>
  )
}

function PencilIcon() {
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
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

/** Opens the settings panel (desktop header; on phones it lives in the bottom bar). */
function SettingsButton() {
  const show = useSettingsPanel((s) => s.show)
  return (
    <button
      type="button"
      aria-label="Settings"
      title="Settings"
      onClick={show}
      className="grid size-11 cursor-pointer place-items-center rounded-full text-desk-text hover:bg-desk-text/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-text"
    >
      <GearIcon />
    </button>
  )
}
