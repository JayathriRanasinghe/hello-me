import { describe, expect, it } from 'vitest'
import { addDays, addMonths, isValidDate, longDate, nowStamp, today, weekdayName } from './dates'

describe('dates (Sri Lanka time)', () => {
  it('uses Colombo time for today', () => {
    // 20:00 UTC on 17 Dec is 01:30 on 18 Dec in Colombo
    expect(today(new Date('2026-12-17T20:00:00Z'))).toBe('2026-12-18')
  })

  it('adds days and months across boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
    expect(addMonths('2026-12', 1)).toBe('2027-01')
  })

  it('formats names', () => {
    expect(weekdayName('2026-12-18')).toBe('Friday')
    expect(longDate('2026-12-18')).toBe('18 December 2026')
  })

  it('stamps with +05:30', () => {
    expect(nowStamp(new Date('2026-12-18T09:00:00Z'))).toBe('2026-12-18T14:30:00.000+05:30')
  })

  it('validates dates', () => {
    expect(isValidDate('2026-02-30')).toBe(false)
    expect(isValidDate('2026-12-18')).toBe(true)
  })
})
