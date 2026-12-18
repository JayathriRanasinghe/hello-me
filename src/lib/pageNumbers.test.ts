import { describe, expect, it } from 'vitest'
import { calendarPages, dayPages, goodThingsPages } from './pageNumbers'

describe('page numbers', () => {
  it('runs days, then good things, then calendar without overlap', () => {
    expect(dayPages('2026-01-01')).toEqual({ left: 8, right: 9 })
    expect(dayPages('2026-12-31')).toEqual({ left: 736, right: 737 })
    expect(goodThingsPages('2026-01').left).toBe(738)
    expect(goodThingsPages('2026-12').right).toBe(761)
    expect(calendarPages('2026-01').left).toBe(762)
    expect(dayPages('2028-12-31').right).toBe(739)
    expect(goodThingsPages('2028-01').left).toBe(740)
  })
})
