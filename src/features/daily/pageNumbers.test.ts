import { describe, expect, it } from 'vitest'
import { dayOfYear, dayPageNumbers } from './pageNumbers'

describe('day page numbers', () => {
  it('counts the day of the year', () => {
    expect(dayOfYear('2026-01-01')).toBe(1)
    expect(dayOfYear('2026-12-31')).toBe(365)
    expect(dayOfYear('2028-12-31')).toBe(366)
    expect(dayOfYear('2028-03-01')).toBe(61)
  })

  it('numbers the spread 2·dayOfYear + 6 and the next page', () => {
    expect(dayPageNumbers('2026-01-01')).toEqual({ left: 8, right: 9 })
    expect(dayPageNumbers('2026-12-18')).toEqual({ left: 710, right: 711 })
  })
})
