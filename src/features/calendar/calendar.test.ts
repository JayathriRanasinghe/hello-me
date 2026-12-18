import { describe, expect, it } from 'vitest'
import { daysInMonth, monthGrid, weekdayIndex } from './grid'
import {
  HOLIDAYS,
  availableYears,
  daysOfMonth,
  daysOfYear,
  parseHolidayFile,
  poyaDaysFrom,
  upcomingAfter,
  type HolidayFile,
} from './holidays'
import { buildIcs, escapeText, eveningBeforeUtc, foldLine, utcStamp } from './ics'

describe('monthGrid', () => {
  it('derives weekday offsets from the dates', () => {
    expect(weekdayIndex('2026-12-18')).toBe(5) // Friday
    const dec = monthGrid('2026-12') // 1 Dec 2026 is a Tuesday
    expect(dec[0].slice(0, 3)).toEqual([null, null, '2026-12-01'])
    expect(dec.flat().filter(Boolean)).toHaveLength(31)
    expect(dec.every((w) => w.length === 7)).toBe(true)
  })
  it('handles a month starting on Sunday and February in leap years', () => {
    expect(monthGrid('2026-02')[0][0]).toBe('2026-02-01') // Sunday
    expect(monthGrid('2026-02')).toHaveLength(4)
    expect(daysInMonth('2028-02')).toBe(29)
    expect(daysInMonth('2027-02')).toBe(28)
  })
  it('lays out a 6-week month', () => {
    const aug = monthGrid('2026-08') // 1 Aug 2026 is a Saturday
    expect(aug[0][6]).toBe('2026-08-01')
    expect(aug).toHaveLength(6)
  })
})

describe('holiday data', () => {
  it('loads every data/<year>.json and each one is valid', () => {
    expect(availableYears().length).toBeGreaterThan(0)
    for (const [year, file] of HOLIDAYS) {
      expect(file.source).toMatch(/^https:\/\//)
      expect(file.days.every((d) => d.date.startsWith(`${year}-`))).toBe(true)
      // a Sri Lankan year has 12 or 13 Poya days
      const poyas = file.days.filter((d) => d.kind === 'poya').length
      expect(poyas === 12 || poyas === 13).toBe(true)
    }
  })
  it('rejects malformed files', () => {
    expect(() => parseHolidayFile(2026, { days: [] })).toThrow(/source/)
    expect(() =>
      parseHolidayFile(2026, {
        source: 'https://x',
        days: [{ date: '2027-01-01', name: 'x', kind: 'poya' }],
      }),
    ).toThrow(/date/)
    expect(() =>
      parseHolidayFile(2026, {
        source: 'https://x',
        days: [{ date: '2026-01-01', name: 'x', kind: 'feast' }],
      }),
    ).toThrow(/kind/)
  })

  const data = new Map<number, HolidayFile>([
    [
      2030,
      parseHolidayFile(2030, {
        source: 'https://example.test',
        days: [
          { date: '2030-02-10', name: 'B', kind: 'holiday', note: '' },
          { date: '2030-01-05', name: 'A', kind: 'poya', note: 'n' },
          { date: '2030-02-20', name: 'C', kind: 'poya', note: '' },
        ],
      }),
    ],
  ])
  it('queries by year, month and what comes next', () => {
    expect(daysOfYear(2031, data)).toBeNull()
    expect(daysOfMonth('2031-01', data)).toBeNull()
    expect(daysOfMonth('2030-03', data)).toEqual([])
    expect(daysOfMonth('2030-02', data)?.map((d) => d.name)).toEqual(['B', 'C'])
    expect(upcomingAfter('2030-01-05', 5, data).map((d) => d.name)).toEqual(['B', 'C'])
    expect(poyaDaysFrom('2030-01-06', data).map((d) => d.name)).toEqual(['C'])
  })
})

describe('buildIcs', () => {
  const now = new Date('2026-12-18T08:30:00Z')
  const days = [
    {
      date: '2026-12-23',
      name: 'Unduvap Full Moon Poya Day',
      kind: 'poya' as const,
      note: 'Bodhi sapling, Sangamitta',
    },
    { date: '2027-01-22', name: 'Duruthu Full Moon Poya Day', kind: 'poya' as const, note: '' },
  ]

  it('writes all-day events with CRLF line endings, UIDs and DTSTAMP', () => {
    const ics = buildIcs(days, { reminders: false, now })
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
    expect(ics).toContain('DTSTART;VALUE=DATE:20261223\r\nDTEND;VALUE=DATE:20261224\r\n')
    expect(ics).toContain('DTSTAMP:20261218T083000Z')
    expect(ics).toContain('DESCRIPTION:Bodhi sapling\\, Sangamitta')
    const uids = ics.match(/^UID:.*$/gm) ?? []
    expect(uids).toHaveLength(2)
    expect(new Set(uids).size).toBe(2)
    expect(ics).not.toContain('VALARM')
  })

  it('adds an alarm at 18:00 Sri Lanka time the evening before', () => {
    const ics = buildIcs(days, { reminders: true, now })
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2)
    expect(ics).toContain('TRIGGER;VALUE=DATE-TIME:20261222T123000Z')
    expect(eveningBeforeUtc('2027-01-01')).toBe('20261231T123000Z')
  })

  it('folds long lines at 75 octets without splitting characters', () => {
    const long = `SUMMARY:${'a'.repeat(200)}`
    const folded = foldLine(long)
    const parts = folded.split('\r\n')
    expect(parts.every((p) => new TextEncoder().encode(p).length <= 75)).toBe(true)
    expect(parts.slice(1).every((p) => p.startsWith(' '))).toBe(true)
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join('')).toBe(long)

    const sinhala = `SUMMARY:${'පෝය'.repeat(20)}`
    const sp = foldLine(sinhala).split('\r\n')
    expect(sp.every((p) => new TextEncoder().encode(p).length <= 75)).toBe(true)
    expect(sp.map((p, i) => (i ? p.slice(1) : p)).join('')).toBe(sinhala)
    expect(foldLine('SHORT:x')).toBe('SHORT:x')
  })

  it('escapes text and formats stamps', () => {
    expect(escapeText('a;b,c\\d\ne')).toBe('a\\;b\\,c\\\\d\\ne')
    expect(utcStamp(now)).toBe('20261218T083000Z')
  })
})
