import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DayPage } from '@/data'

const state = vi.hoisted(() => ({ days: undefined as DayPage[] | undefined }))

vi.mock('@/data', () => ({ useMonthDays: () => state.days }))
vi.mock('@/book', () => ({
  Spread: ({ left, right }: { left: React.ReactNode; right: React.ReactNode }) => (
    <div>
      {left}
      {right}
    </div>
  ),
  Page: ({ children, label }: { children: React.ReactNode; label?: string }) => (
    <section aria-label={label}>{children}</section>
  ),
}))

import { emptyDayPage } from '@/data/repositories'
import { GoodThingsRoute } from './index'

const day = (date: string, patch: Partial<DayPage>): DayPage => ({ ...emptyDayPage(date), ...patch })

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/good-things/:month" element={<GoodThingsRoute />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('GoodThingsRoute', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-18T06:00:00Z'))
    state.days = [
      day('2026-12-02', {
        grateful: ['First mango of the season', '', ''],
        mood: 4,
        thankYou: 'Amma, for lunch',
      }),
      day('2026-12-06', { grateful: ['Nangi got her letter', 'Rain', ''], mood: 5, thankYou: 'Amma' }),
    ]
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('redirects a future month to the current one', () => {
    renderAt('/good-things/2027-01')
    expect(screen.getByRole('heading', { name: "December's good things" })).toBeInTheDocument()
  })

  it('shows the count, stats and notes', () => {
    renderAt('/good-things/2026-12')
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('Amma')).toBeInTheDocument()
    expect(screen.getAllByText('6 December')).toHaveLength(3)
    expect(screen.getByText('2 of 18')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('unfolds a memory from the jar', () => {
    renderAt('/good-things/2026-12')
    fireEvent.click(screen.getByRole('button', { name: 'Pick a memory from the jar' }))
    expect(screen.getByRole('button', { name: 'Pick another memory' })).toBeInTheDocument()
    expect(screen.getAllByText(/Just picked/)).toHaveLength(1)
  })

  it('shows a friendly empty state', () => {
    state.days = []
    renderAt('/good-things/2026-11')
    expect(screen.getAllByText(/Your jar is empty for now/)).toHaveLength(2)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
