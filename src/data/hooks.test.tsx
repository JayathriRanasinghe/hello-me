import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { useDayPage, useMonthDays, useSettings } from './hooks'
import { dayRepo, emptyDayPage } from './repositories'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('hooks', () => {
  it('useDayPage gives an empty page, then follows repo and direct db writes', async () => {
    const { result } = renderHook(() => useDayPage('2026-12-18'))
    await waitFor(() => expect(result.current).toEqual(emptyDayPage('2026-12-18')))
    await dayRepo.update('2026-12-18', { entry: 'hi' })
    await waitFor(() => expect(result.current?.entry).toBe('hi'))
    await db.days.put({ ...emptyDayPage('2026-12-18'), entry: 'from sync', updatedAt: 'x' })
    await waitFor(() => expect(result.current?.entry).toBe('from sync'))
  })

  it('useDayPage never returns another date while loading', async () => {
    await dayRepo.update('2026-12-18', { entry: 'eighteenth' })
    const { result, rerender } = renderHook(({ date }) => useDayPage(date), {
      initialProps: { date: '2026-12-18' },
    })
    await waitFor(() => expect(result.current?.entry).toBe('eighteenth'))
    rerender({ date: '2026-12-19' })
    expect(result.current === undefined || result.current.date === '2026-12-19').toBe(true)
    await waitFor(() => expect(result.current).toEqual(emptyDayPage('2026-12-19')))
  })

  it('useMonthDays and useSettings', async () => {
    const days = renderHook(() => useMonthDays('2026-12'))
    const settings = renderHook(() => useSettings())
    await waitFor(() => expect(days.result.current).toEqual([]))
    await waitFor(() => expect(settings.result.current?.poyaReminders).toBe(true))
    await dayRepo.update('2026-12-02', { entry: 'b' })
    await dayRepo.update('2026-12-01', { entry: 'a' })
    await waitFor(() => expect(days.result.current?.map((d) => d.date)).toEqual(['2026-12-01', '2026-12-02']))
  })
})
