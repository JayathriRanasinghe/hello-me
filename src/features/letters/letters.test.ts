import { describe, expect, it } from 'vitest'
import type { Letter } from '@/data/models'
import {
  daysToGoLabel,
  daysUntil,
  defaultOpensOn,
  futureTitle,
  isSealed,
  isValidOpensOn,
  minOpensOn,
  partitionFuture,
  pastLetters,
} from './letters'

const letter = (p: Partial<Letter>): Letter => ({
  id: p.id ?? 'x',
  kind: 'future',
  title: '',
  body: '',
  writtenOn: '2026-01-01',
  opensOn: null,
  updatedAt: '2026-01-01T00:00:00+05:30',
  deleted: false,
  ...p,
})

describe('daysUntil', () => {
  it('counts calendar days', () => {
    expect(daysUntil('2026-12-18', '2026-12-18')).toBe(0)
    expect(daysUntil('2026-12-18', '2026-12-19')).toBe(1)
    expect(daysUntil('2026-12-18', '2027-12-18')).toBe(365)
    expect(daysUntil('2027-12-18', '2028-12-18')).toBe(366) // leap year
    expect(daysUntil('2026-12-18', '2026-12-01')).toBe(-17)
  })
  it('labels singular and plural', () => {
    expect(daysToGoLabel(1)).toBe('day to go')
    expect(daysToGoLabel(2)).toBe('days to go')
  })
})

describe('pastLetters', () => {
  it('keeps past letters only, newest first', () => {
    const list = [
      letter({ id: 'a', kind: 'past', writtenOn: '2025-03-01' }),
      letter({ id: 'b', kind: 'future', opensOn: '2027-01-01' }),
      letter({ id: 'c', kind: 'past', writtenOn: '2026-06-01' }),
      letter({ id: 'd', kind: 'past', writtenOn: '2026-07-01', deleted: true }),
    ]
    expect(pastLetters(list).map((l) => l.id)).toEqual(['c', 'a'])
  })
})

describe('partitionFuture', () => {
  const today = '2026-12-18'
  const list = [
    letter({ id: 'later', opensOn: '2028-01-01' }),
    letter({ id: 'soon', opensOn: '2026-12-19' }),
    letter({ id: 'today', opensOn: '2026-12-18' }),
    letter({ id: 'old', opensOn: '2025-05-05' }),
    letter({ id: 'past', kind: 'past' }),
    letter({ id: 'gone', opensOn: '2026-12-20', deleted: true }),
  ]
  it('splits sealed (soonest first) and openable (newest first)', () => {
    const { sealed, openable } = partitionFuture(list, today)
    expect(sealed.map((l) => l.id)).toEqual(['soon', 'later'])
    expect(openable.map((l) => l.id)).toEqual(['today', 'old'])
  })
  it('a letter opens on its opensOn day', () => {
    expect(isSealed(letter({ opensOn: '2026-12-18' }), today)).toBe(false)
    expect(isSealed(letter({ opensOn: '2026-12-19' }), today)).toBe(true)
    expect(isSealed(letter({ kind: 'past' }), today)).toBe(false)
  })
})

describe('opening dates', () => {
  it('defaults to one year from today', () => {
    expect(defaultOpensOn('2026-12-18')).toBe('2027-12-18')
    expect(defaultOpensOn('2028-02-29')).toBe('2029-02-28')
  })
  it('must be tomorrow or later', () => {
    expect(minOpensOn('2026-12-31')).toBe('2027-01-01')
    expect(isValidOpensOn('2026-12-18', '2026-12-18')).toBe(false)
    expect(isValidOpensOn('2026-12-19', '2026-12-18')).toBe(true)
    expect(isValidOpensOn('2027-02-30', '2026-12-18')).toBe(false)
    expect(isValidOpensOn('', '2026-12-18')).toBe(false)
  })
  it('titles future letters by the year they open', () => {
    expect(futureTitle('2027-12-18')).toBe('To me, in 2027')
  })
})
