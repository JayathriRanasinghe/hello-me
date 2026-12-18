import { describe, expect, it } from 'vitest'
import { emptyDayPage } from '@/data/repositories'
import type { DayPage } from '@/data'
import {
  buildMonthly,
  dayAndMonth,
  daysInMonth,
  goodThingsPageNumbers,
  jarNotes,
  pickMemory,
  thankedName,
} from './buildMonthly'
import { notesToShow } from './notes'

const day = (date: string, patch: Partial<DayPage> = {}): DayPage => ({ ...emptyDayPage(date), ...patch })

describe('thankedName', () => {
  it('takes the name before the first comma or "for"', () => {
    expect(thankedName('Amma, for the kiribath')).toBe('Amma')
    expect(thankedName('Kasun for fixing the bug')).toBe('Kasun')
    expect(thankedName('  my sister Nadia.  ')).toBe('my sister Nadia')
    expect(thankedName('Fortune cookie maker')).toBe('Fortune cookie maker')
    expect(thankedName('for nothing')).toBe('')
  })
})

describe('buildMonthly', () => {
  it('handles an empty month', () => {
    expect(buildMonthly('2026-12', [], '2026-12-18')).toEqual({
      goodThings: [],
      count: 0,
      mostThanked: null,
      brightestDay: null,
      daysWritten: 0,
      daysElapsed: 18,
    })
  })

  it('collects non-empty good things in date order', () => {
    const s = buildMonthly(
      '2026-12',
      [
        day('2026-12-09', { grateful: ['Fixed the tap', '  ', 'Tea'] }),
        day('2026-12-02', { grateful: ['First mango', '', ''] }),
        day('2026-11-30', { grateful: ['Other month', '', ''] }),
        day('2026-12-05', { grateful: ['Deleted', '', ''], deleted: true }),
      ],
      '2026-12-18',
    )
    expect(s.goodThings).toEqual([
      { date: '2026-12-02', text: 'First mango' },
      { date: '2026-12-09', text: 'Fixed the tap' },
      { date: '2026-12-09', text: 'Tea' },
    ])
    expect(s.count).toBe(3)
  })

  it('finds the most thanked person, case-insensitively, ties to the most recent', () => {
    const s = buildMonthly(
      '2026-12',
      [
        day('2026-12-01', { thankYou: 'amma, for dinner' }),
        day('2026-12-02', { thankYou: 'Kasun for the help' }),
        day('2026-12-03', { thankYou: 'Amma for listening' }),
        day('2026-12-04', { thankYou: 'Kasun, again' }),
      ],
      '2026-12-18',
    )
    expect(s.mostThanked).toBe('Kasun')
    const t = buildMonthly(
      '2026-12',
      [
        day('2026-12-01', { thankYou: 'Kasun' }),
        day('2026-12-02', { thankYou: 'amma' }),
        day('2026-12-03', { thankYou: 'Amma, for tea' }),
      ],
      '2026-12-18',
    )
    expect(t.mostThanked).toBe('Amma')
  })

  it('picks the brightest day by mood, then good things, then the later date', () => {
    const base = [
      day('2026-12-01', { mood: 4, grateful: ['a', '', ''] }),
      day('2026-12-02', { mood: 5, grateful: ['a', '', ''] }),
      day('2026-12-03', { mood: 5, grateful: ['a', 'b', ''] }),
      day('2026-12-04', { mood: 5, grateful: ['a', 'b', ''] }),
      day('2026-12-05', { mood: 3, grateful: ['a', 'b', 'c'] }),
    ]
    expect(buildMonthly('2026-12', base, '2026-12-18').brightestDay).toBe('2026-12-04')
    expect(buildMonthly('2026-12', base.slice(0, 3), '2026-12-18').brightestDay).toBe('2026-12-03')
    expect(buildMonthly('2026-12', [day('2026-12-01', { entry: 'x' })], '2026-12-18').brightestDay).toBeNull()
  })

  it('counts days written and days elapsed', () => {
    const days = [
      day('2026-11-01', { entry: 'x' }),
      day('2026-11-02', { mood: 2 }),
      day('2026-11-03', { tags: ['a'] }),
      day('2026-11-04', { prompt: 'Only a prompt' }),
      day('2026-11-05', { entry: '   ' }),
    ]
    const s = buildMonthly('2026-11', days, '2026-12-18')
    expect(s.daysWritten).toBe(3)
    expect(s.daysElapsed).toBe(30)
    expect(buildMonthly('2028-02', [], '2028-03-01').daysElapsed).toBe(29)
    expect(buildMonthly('2027-01', [], '2026-12-18').daysElapsed).toBe(0)
  })
})

describe('helpers', () => {
  it('daysInMonth', () => {
    expect(daysInMonth('2026-02')).toBe(28)
    expect(daysInMonth('2028-02')).toBe(29)
    expect(daysInMonth('2026-12')).toBe(31)
  })

  it('pickMemory never repeats the previous pick when it can', () => {
    expect(pickMemory(0, null)).toBeNull()
    expect(pickMemory(1, 0)).toBe(0)
    for (const r of [0, 0.3, 0.5, 0.99]) {
      const i = pickMemory(4, 2, () => r)!
      expect(i).not.toBe(2)
      expect(i).toBeGreaterThanOrEqual(0)
      expect(i).toBeLessThan(4)
    }
    expect(pickMemory(4, null, () => 0.99)).toBe(3)
  })

  it('jarNotes grows with the count and is capped', () => {
    expect(jarNotes(0)).toBe(0)
    expect(jarNotes(1)).toBe(1)
    expect(jarNotes(10)).toBe(2)
    expect(jarNotes(54)).toBe(11)
    expect(jarNotes(93)).toBe(12)
  })

  it('page numbers follow the last day page of the year', () => {
    expect(goodThingsPageNumbers('2026-01')).toEqual({ left: 738, right: 739 })
    expect(goodThingsPageNumbers('2026-12')).toEqual({ left: 760, right: 761 })
    expect(goodThingsPageNumbers('2028-01')).toEqual({ left: 740, right: 741 })
  })

  it('dayAndMonth', () => {
    expect(dayAndMonth('2026-12-06')).toBe('6 December')
  })

  it('notesToShow: most recent first, picked first, at most six', () => {
    const things = Array.from({ length: 8 }, (_, i) => ({ date: `2026-12-0${i + 1}`, text: `t${i}` }))
    expect(notesToShow(things, null).map((t) => t.text)).toEqual(['t7', 't6', 't5', 't4', 't3', 't2'])
    expect(notesToShow(things, things[0]).map((t) => t.text)).toEqual(['t0', 't7', 't6', 't5', 't4', 't3'])
    expect(notesToShow(things, things[6]).map((t) => t.text)).toEqual(['t6', 't7', 't5', 't4', 't3', 't2'])
  })
})
