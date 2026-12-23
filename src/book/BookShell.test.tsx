import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useParams } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BookShell } from './BookShell'
import { ClosedCover } from './ClosedCover'
import { FLIP_END_MS, FLIP_MID_MS, NOTEPAD_SWAP_NEXT_MS } from './layout'
import { Page } from './Page'
import { Spread } from './Spread'
import { useBookStore } from './store'

function Day() {
  const { date } = useParams()
  return <Spread left={<Page label={`Diary ${date}`}>{date}</Page>} right={<Page number={9}>right</Page>} />
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      {
        element: <BookShell />,
        children: [
          { path: '/', element: <ClosedCover>cover art</ClosedCover> },
          { path: '/letters', element: <Spread left={<Page>letters</Page>} right={<Page>sealed</Page>} /> },
          { path: '/day/:date', element: <Day /> },
          {
            path: '/good-things/:month',
            element: <Spread left={<Page>jar</Page>} right={<Page>notes</Page>} />,
          },
        ],
      },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('BookShell', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: false })
    vi.setSystemTime(new Date('2026-12-18T10:00:00+05:30'))
    useBookStore.setState({ turn: null, half: 'left', scale: 1 })
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('shows the location and marks the current section tab', () => {
    renderAt('/day/2026-12-18')
    expect(screen.getByText('Friday 18 Dec · today')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Daily pages' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Letters' })).not.toHaveAttribute('aria-current')
    expect(screen.getByText('— 9 —')).toBeInTheDocument()
  })

  it('hides the tabs on the cover and disables "Previous page"', () => {
    renderAt('/')
    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Previous/ })).toBeDisabled()
    expect(screen.getByText('cover art')).toBeInTheDocument()
  })

  it('turns the page, swapping content at the midpoint, and ignores clicks while turning', () => {
    const router = renderAt('/day/2026-12-17')
    fireEvent.click(screen.getAllByRole('button', { name: /Next page/ })[0])
    expect(useBookStore.getState().turn?.dir).toBe('next')
    // A second turn while the first runs is ignored.
    fireEvent.click(screen.getAllByRole('button', { name: /Previous page/ })[0])
    expect(router.state.location.pathname).toBe('/day/2026-12-17')
    act(() => void vi.advanceTimersByTime(FLIP_MID_MS))
    expect(router.state.location.pathname).toBe('/day/2026-12-18')
    act(() => void vi.advanceTimersByTime(FLIP_END_MS - FLIP_MID_MS))
    expect(useBookStore.getState().turn).toBeNull()
  })

  it('turns with the horizontal leaf and the scaled two-page book', () => {
    renderAt('/day/2026-12-17')
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(document.querySelector('.book-leaf.book-leaf-next')).not.toBeNull()
    expect(document.querySelector('.notepad-leaf')).toBeNull()
    expect(document.querySelector('.notepad')).toBeNull()
    // Up/Down are left alone on wide screens.
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    fireEvent.keyDown(document.body, { key: 'ArrowDown' })
    expect(useBookStore.getState().turn).toBeNull()
  })

  it('turns pages with the arrow keys, but not while typing', () => {
    const router = renderAt('/day/2026-12-18')
    const input = document.createElement('input')
    document.body.append(input)
    fireEvent.keyDown(input, { key: 'ArrowLeft' })
    expect(useBookStore.getState().turn).toBeNull()
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    expect(useBookStore.getState().turn?.dir).toBe('prev')
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    expect(router.state.location.pathname).toBe('/day/2026-12-17')
    input.remove()
  })

  it('"Write today" turns back to today from good things', () => {
    const router = renderAt('/good-things/2026-12')
    fireEvent.click(screen.getByRole('button', { name: 'Write today' }))
    expect(useBookStore.getState().turn).toMatchObject({ dir: 'prev', to: '/day/2026-12-18' })
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    expect(router.state.location.pathname).toBe('/day/2026-12-18')
  })
})

describe('BookShell on a narrow screen (notepad mode)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: false })
    vi.setSystemTime(new Date('2026-12-18T10:00:00+05:30'))
    useBookStore.setState({ turn: null, half: 'left', scale: 1 })
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('reads a spread one page at a time, and arrives on the right half when turning back', () => {
    const router = renderAt('/day/2026-12-17')
    expect(screen.getByText('2026-12-17').closest('[hidden]')).toBeNull()
    expect(screen.getByText('right').closest('[hidden]')).not.toBeNull()

    // Next on the left half shows the right half of the same spread.
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    expect(router.state.location.pathname).toBe('/day/2026-12-17')
    expect(screen.getByText('right').closest('[hidden]')).toBeNull()

    // Next again turns to the next day, on its left half.
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    expect(router.state.location.pathname).toBe('/day/2026-12-18')
    expect(useBookStore.getState().half).toBe('left')

    // Back from the left half goes to the previous day's right half.
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    expect(router.state.location.pathname).toBe('/day/2026-12-17')
    expect(useBookStore.getState().half).toBe('right')
  })

  it('uses the vertical notepad leaf, real size, and a bottom bar instead of side tabs', () => {
    useBookStore.setState({ scale: 0.6 })
    renderAt('/day/2026-12-17')
    expect(useBookStore.getState().scale).toBe(1)
    expect(document.querySelector('.notepad')).not.toBeNull()
    const sections = screen.getByRole('navigation', { name: 'Sections' })
    expect(within(sections).getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page')
    expect(within(sections).getByRole('link', { name: 'Holidays' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('button', { name: 'Write today' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(document.querySelector('.notepad-leaf.notepad-leaf-next')).not.toBeNull()
    // The blank leaf covers the page as it lifts, so the next page is swapped in straight away.
    act(() => void vi.advanceTimersByTime(NOTEPAD_SWAP_NEXT_MS))
    expect(useBookStore.getState().half).toBe('right')
    expect(document.querySelector('.book-leaf')).toBeNull()
  })

  it('turns with ArrowUp / ArrowDown too, but not while typing', () => {
    const router = renderAt('/day/2026-12-18')
    const input = document.createElement('textarea')
    document.body.append(input)
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(useBookStore.getState().turn).toBeNull()
    fireEvent.keyDown(document.body, { key: 'ArrowUp' })
    expect(useBookStore.getState().turn?.dir).toBe('prev')
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    expect(router.state.location.pathname).toBe('/day/2026-12-17')
    expect(useBookStore.getState().half).toBe('right')
    fireEvent.keyDown(document.body, { key: 'ArrowDown' })
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    expect(router.state.location.pathname).toBe('/day/2026-12-18')
    expect(useBookStore.getState().half).toBe('left')
    input.remove()
  })

  it('swipe up turns to the next page and swipe down back; mouse drags and typing are ignored', () => {
    renderAt('/day/2026-12-17')
    const page = screen.getByText('2026-12-17')
    const swipe = (target: Element, from: number, to: number, pointerType = 'touch') => {
      fireEvent.pointerDown(target, {
        pointerId: 1,
        pointerType,
        isPrimary: true,
        clientX: 100,
        clientY: from,
      })
      fireEvent.pointerUp(target, { pointerId: 1, pointerType, isPrimary: true, clientX: 104, clientY: to })
    }

    swipe(page, 400, 300, 'mouse')
    expect(useBookStore.getState().turn).toBeNull()
    swipe(page, 400, 380)
    expect(useBookStore.getState().turn).toBeNull()

    swipe(page, 400, 300)
    expect(useBookStore.getState().turn).toMatchObject({ dir: 'next', half: 'right' })
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
    expect(useBookStore.getState().half).toBe('right')

    swipe(screen.getByText('right'), 200, 320)
    expect(useBookStore.getState().turn).toMatchObject({ dir: 'prev', half: 'left' })
    act(() => void vi.advanceTimersByTime(FLIP_END_MS))
  })

  it('shows the cover full size, without the bottom bar', () => {
    renderAt('/')
    expect(screen.getByRole('region', { name: 'Cover' })).toHaveClass('notepad-sheet')
    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Next page' })).not.toBeInTheDocument()
  })
})
