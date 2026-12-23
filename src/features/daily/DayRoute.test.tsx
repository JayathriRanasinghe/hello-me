import { cleanup, act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DayPage } from '@/data'

const state = vi.hoisted(() => ({
  page: undefined as DayPage | undefined,
  update: vi.fn(),
  goods: [] as { date: string; text: string }[],
  letters: [] as unknown[],
}))

vi.mock('@/data', async () => {
  const repos = await import('@/data/repositories')
  return {
    emptyDayPage: repos.emptyDayPage,
    useDayPage: () => state.page,
    useGoodThingsBefore: (_date: string, enabled: boolean) => (enabled ? state.goods : []),
    useLetters: () => state.letters,
    isSealed: (l: { kind: string; opensOn: string | null }, on: string) =>
      l.kind === 'future' && !!l.opensOn && l.opensOn > on,
    dayRepo: { update: (...args: unknown[]) => state.update(...args) },
  }
})
vi.mock('@/sync', () => ({ SyncStatus: () => <span>Saved on this device</span> }))
vi.mock('@/book', () => ({
  Spread: ({ left, right }: { left: React.ReactNode; right: React.ReactNode }) => (
    <div>
      {left}
      {right}
    </div>
  ),
  Page: ({ children, number, label }: { children: React.ReactNode; number?: number; label?: string }) => (
    <section aria-label={label}>
      {children}
      <footer>{number}</footer>
    </section>
  ),
}))

import { emptyDayPage } from '@/data/repositories'
import { DayRoute } from './index'
import { hardPromptFor } from './hardDay'
import { promptFor } from './prompts'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/day/:date" element={<DayRoute />} />
        <Route path="/today" element={<div>today redirect</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('DayRoute', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    vi.setSystemTime(new Date('2026-12-18T06:00:00Z'))
    state.page = {
      ...emptyDayPage('2026-12-17'),
      entry: 'Long day.',
      mood: 3,
      grateful: ['Sea breeze', '', ''],
    }
    state.update = vi.fn(async () => state.page!)
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('redirects invalid and future dates to /today', () => {
    renderAt('/day/2026-02-30')
    expect(screen.getByText('today redirect')).toBeInTheDocument()
  })

  it('redirects a date after today', () => {
    renderAt('/day/2026-12-19')
    expect(screen.getByText('today redirect')).toBeInTheDocument()
  })

  it('renders both pages with stored values, prompt and page numbers', () => {
    renderAt('/day/2026-12-17')
    expect(screen.getByRole('heading', { name: 'Thursday' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Diary entry/)).toHaveValue('Long day.')
    expect(screen.getByRole('radio', { name: 'Okay' })).toBeChecked()
    expect(screen.getByLabelText('Good thing 1')).toHaveValue('Sea breeze')
    expect(screen.getByText(promptFor('2026-12-17'))).toBeInTheDocument()
    expect(screen.getByText('708')).toBeInTheDocument()
    expect(screen.getByText('709')).toBeInTheDocument()
  })

  it('shows a disabled empty spread while loading', () => {
    state.page = undefined
    renderAt('/day/2026-12-18')
    expect(screen.getByLabelText(/Diary entry/)).toBeDisabled()
  })

  it('debounces saves and stores the prompt with the first answer', async () => {
    renderAt('/day/2026-12-17')
    const entry = screen.getByLabelText(/Diary entry/)
    fireEvent.focus(entry)
    fireEvent.change(entry, { target: { value: 'Long day. Rain.' } })
    expect(state.update).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(700)
    })
    expect(state.update).toHaveBeenCalledWith('2026-12-17', { entry: 'Long day. Rain.' })

    const answer = screen.getByLabelText(promptFor('2026-12-17'))
    fireEvent.change(answer, { target: { value: 'The rain' } })
    fireEvent.blur(answer)
    await act(async () => {})
    expect(state.update).toHaveBeenLastCalledWith('2026-12-17', {
      answer: 'The rain',
      prompt: promptFor('2026-12-17'),
    })
  })

  it('keeps what is being typed when the live record changes underneath', () => {
    const view = renderAt('/day/2026-12-17')
    const entry = screen.getByLabelText(/Diary entry/)
    fireEvent.focus(entry)
    fireEvent.change(entry, { target: { value: 'Typing now' } })
    state.page = { ...state.page!, entry: 'Typing' }
    view.rerender(
      <MemoryRouter initialEntries={['/day/2026-12-17']}>
        <Routes>
          <Route path="/day/:date" element={<DayRoute />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByLabelText(/Diary entry/)).toHaveValue('Typing now')
  })

  it('adds tags on Enter and removes them, saving immediately', async () => {
    renderAt('/day/2026-12-17')
    const input = screen.getByLabelText(/Add a tag/)
    fireEvent.change(input, { target: { value: 'rain' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    await act(async () => {})
    expect(state.update).toHaveBeenLastCalledWith('2026-12-17', { tags: ['rain'] })
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag rain' }))
    await act(async () => {})
    expect(state.update).toHaveBeenLastCalledWith('2026-12-17', { tags: [] })
  })

  it('flushes pending changes on unmount', async () => {
    const view = renderAt('/day/2026-12-17')
    fireEvent.change(screen.getByLabelText('Weather'), { target: { value: 'Humid' } })
    view.unmount()
    await act(async () => {})
    expect(state.update).toHaveBeenCalledWith('2026-12-17', { weather: 'Humid' })
  })

  describe('on a hard day (the lowest mood)', () => {
    it('asks less: a gentle note, a gentler prompt, one of their good days and a letter', () => {
      state.page = { ...emptyDayPage('2026-12-10'), mood: 1, updatedAt: 'x' }
      state.goods = [{ date: '2026-11-02', text: 'Kiribath with the family' }]
      state.letters = [
        { id: 'l1', kind: 'past', title: 'To me', body: 'hi', writtenOn: '2026-01-01', opensOn: null },
      ]
      renderAt('/day/2026-12-10')
      expect(screen.getByText("Some days, one is enough. Or none. That's okay too.")).toBeInTheDocument()
      expect(screen.getByText(hardPromptFor('2026-12-10'))).toBeInTheDocument()
      expect(screen.getByText('Kiribath with the family')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Read it' })).toHaveAttribute('href', '/letters')
    })

    it('says it counts once something is written', () => {
      state.page = { ...emptyDayPage('2026-12-10'), mood: 1, entry: 'Rough one.', updatedAt: 'x' }
      state.goods = []
      state.letters = []
      renderAt('/day/2026-12-10')
      expect(screen.getByText('You wrote it down. That counts. Tomorrow is a new page.')).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'Read it' })).not.toBeInTheDocument()
    })

    it('offers no sealed letter, and changes nothing on an ordinary day', () => {
      state.page = { ...emptyDayPage('2026-12-10'), mood: 3, updatedAt: 'x' }
      state.goods = [{ date: '2026-11-02', text: 'Kiribath with the family' }]
      state.letters = [
        {
          id: 'l2',
          kind: 'future',
          title: 'Later',
          body: 'x',
          writtenOn: '2026-01-01',
          opensOn: '2027-12-31',
        },
      ]
      renderAt('/day/2026-12-10')
      expect(screen.queryByText(/one is enough/)).not.toBeInTheDocument()
      expect(screen.getByText(promptFor('2026-12-10'))).toBeInTheDocument()
      expect(screen.queryByText('Kiribath with the family')).not.toBeInTheDocument()
    })
  })
})
