import { describe, expect, it } from 'vitest'
import { canonicalPath, locationLabel, neighbors, order, parseBookPath } from './navigation'

const TODAY = '2026-12-18'

describe('neighbors', () => {
  it('cover has only a next page: contents', () => {
    expect(neighbors('/', TODAY)).toEqual({ next: '/contents' })
  })

  it('contents sits between cover and this year’s vision board', () => {
    expect(neighbors('/contents', TODAY)).toEqual({ prev: '/', next: '/vision/2026' })
  })

  it('vision board (any year) goes back to contents and on to letters', () => {
    expect(neighbors('/vision/2026', TODAY)).toEqual({ prev: '/contents', next: '/letters' })
    expect(neighbors('/vision/2024', TODAY)).toEqual({ prev: '/contents', next: '/letters' })
  })

  it('letters sit between the vision board and today', () => {
    expect(neighbors('/letters', TODAY)).toEqual({ prev: '/vision/2026', next: '/day/2026-12-18' })
  })

  it('a past day page links to the previous and next day', () => {
    expect(neighbors('/day/2026-12-10', TODAY)).toEqual({ prev: '/day/2026-12-09', next: '/day/2026-12-11' })
  })

  it('crosses month and year boundaries for days', () => {
    expect(neighbors('/day/2026-03-01', TODAY).prev).toBe('/day/2026-02-28')
    expect(neighbors('/day/2024-03-01', TODAY).prev).toBe('/day/2024-02-29')
    expect(neighbors('/day/2025-12-31', TODAY).next).toBe('/day/2026-01-01')
    expect(neighbors('/day/2026-11-30', TODAY).next).toBe('/day/2026-12-01')
  })

  it('1 January goes back to letters', () => {
    expect(neighbors('/day/2026-01-01', TODAY)).toEqual({ prev: '/letters', next: '/day/2026-01-02' })
    expect(neighbors('/day/2025-01-01', TODAY).prev).toBe('/letters')
  })

  it('the day before today turns to today', () => {
    expect(neighbors('/day/2026-12-17', TODAY).next).toBe('/day/2026-12-18')
  })

  it('today turns on to this month’s good things', () => {
    expect(neighbors('/day/2026-12-18', TODAY)).toEqual({
      prev: '/day/2026-12-17',
      next: '/good-things/2026-12',
    })
  })

  it('a future day also turns to its month’s good things', () => {
    expect(neighbors('/day/2027-02-03', TODAY).next).toBe('/good-things/2027-02')
  })

  it('/today is treated as today’s day page (trailing slash too)', () => {
    expect(neighbors('/today', TODAY)).toEqual(neighbors('/day/2026-12-18', TODAY))
    expect(neighbors('/today/', TODAY)).toEqual(neighbors('/day/2026-12-18', TODAY))
  })

  it('on 1 January, today goes back to letters', () => {
    expect(neighbors('/today', '2027-01-01')).toEqual({ prev: '/letters', next: '/good-things/2027-01' })
  })

  it('good things of the current month go back to today', () => {
    expect(neighbors('/good-things/2026-12', TODAY)).toEqual({
      prev: '/day/2026-12-18',
      next: '/calendar/2026-12',
    })
  })

  it('good things of a past month go back to its last day', () => {
    expect(neighbors('/good-things/2026-02', TODAY).prev).toBe('/day/2026-02-28')
    expect(neighbors('/good-things/2024-02', TODAY).prev).toBe('/day/2024-02-29')
    expect(neighbors('/good-things/2025-12', TODAY).prev).toBe('/day/2025-12-31')
    expect(neighbors('/good-things/2026-04', TODAY).next).toBe('/calendar/2026-04')
  })

  it('the calendar is the last page', () => {
    expect(neighbors('/calendar/2026-12', TODAY)).toEqual({ prev: '/good-things/2026-12' })
  })

  it('unknown or invalid paths have no neighbors', () => {
    for (const p of [
      '/nope',
      '/day/2026-13-01',
      '/day/2026-02-30',
      '/day/yesterday',
      '/vision/26',
      '/good-things/2026-13',
      '/calendar/2026-1',
      '/day/2026-12-18/extra',
    ]) {
      expect(neighbors(p, TODAY)).toEqual({})
    }
  })

  it('walking forward from the cover reaches the calendar', () => {
    const seen: string[] = []
    let p: string | undefined = '/'
    while (p && seen.length < 20) {
      seen.push(p)
      p = neighbors(p, '2026-01-02').next
    }
    expect(seen).toEqual([
      '/',
      '/contents',
      '/vision/2026',
      '/letters',
      '/day/2026-01-02',
      '/good-things/2026-01',
      '/calendar/2026-01',
    ])
  })

  it('walking back from the calendar reaches the cover', () => {
    const seen: string[] = []
    let p: string | undefined = '/calendar/2026-01'
    while (p && seen.length < 20) {
      seen.push(p)
      p = neighbors(p, '2026-01-02').prev
    }
    expect(seen).toEqual([
      '/calendar/2026-01',
      '/good-things/2026-01',
      '/day/2026-01-02',
      '/day/2026-01-01',
      '/letters',
      '/vision/2026',
      '/contents',
      '/',
    ])
  })
})

describe('order', () => {
  it('follows the section order of the book', () => {
    const book = [
      '/',
      '/contents',
      '/vision/2026',
      '/letters',
      '/day/2026-12-01',
      '/good-things/2026-12',
      '/calendar/2026-12',
    ]
    for (let i = 0; i < book.length; i++) {
      for (let j = 0; j < book.length; j++) {
        expect(order(book[i], book[j], TODAY)).toBe(i < j ? -1 : i > j ? 1 : 0)
      }
    }
  })

  it('compares day pages by date', () => {
    expect(order('/day/2026-12-01', '/day/2026-12-02', TODAY)).toBe(-1)
    expect(order('/day/2026-12-02', '/day/2026-12-01', TODAY)).toBe(1)
    expect(order('/day/2025-12-31', '/day/2026-01-01', TODAY)).toBe(-1)
    expect(order('/day/2026-12-01', '/day/2026-12-01', TODAY)).toBe(0)
  })

  it('treats /today as today’s day page', () => {
    expect(order('/today', '/day/2026-12-18', TODAY)).toBe(0)
    expect(order('/day/2026-12-17', '/today', TODAY)).toBe(-1)
    expect(order('/today', '/letters', TODAY)).toBe(1)
  })

  it('any day page comes before any good-things page, whatever the month', () => {
    expect(order('/day/2026-12-18', '/good-things/2020-01', TODAY)).toBe(-1)
  })

  it('compares months within good things and calendar', () => {
    expect(order('/good-things/2026-11', '/good-things/2026-12', TODAY)).toBe(-1)
    expect(order('/calendar/2026-12', '/calendar/2026-11', TODAY)).toBe(1)
    expect(order('/good-things/2026-12', '/calendar/2026-01', TODAY)).toBe(-1)
  })

  it('compares vision board years', () => {
    expect(order('/vision/2025', '/vision/2026', TODAY)).toBe(-1)
  })

  it('is 0 when either path is unknown', () => {
    expect(order('/nope', '/letters', TODAY)).toBe(0)
    expect(order('/letters', '/day/bad', TODAY)).toBe(0)
  })
})

describe('parseBookPath / canonicalPath', () => {
  it('parses each section', () => {
    expect(parseBookPath('/', TODAY)).toEqual({ section: 'cover' })
    expect(parseBookPath('/vision/2027', TODAY)).toEqual({ section: 'vision', year: 2027 })
    expect(parseBookPath('/calendar/2026-05', TODAY)).toEqual({ section: 'calendar', month: '2026-05' })
  })

  it('canonicalises /today and trailing slashes', () => {
    expect(canonicalPath('/today', TODAY)).toBe('/day/2026-12-18')
    expect(canonicalPath('/letters/', TODAY)).toBe('/letters')
    expect(canonicalPath('/elsewhere', TODAY)).toBe('/elsewhere')
  })
})

describe('locationLabel', () => {
  it('labels each place', () => {
    expect(locationLabel('/', TODAY)).toBe('Cover')
    expect(locationLabel('/contents', TODAY)).toBe('Contents')
    expect(locationLabel('/vision/2026', TODAY)).toBe('Vision board')
    expect(locationLabel('/vision/2025', TODAY)).toBe('Vision board 2025')
    expect(locationLabel('/letters', TODAY)).toBe('Letters')
    expect(locationLabel('/day/2026-12-18', TODAY)).toBe('Friday 18 Dec · today')
    expect(locationLabel('/day/2026-12-17', TODAY)).toBe('Thursday 17 Dec')
    expect(locationLabel('/day/2025-12-17', TODAY)).toBe('Wednesday 17 Dec 2025')
    expect(locationLabel('/good-things/2026-12', TODAY)).toBe('Good things · December')
    expect(locationLabel('/calendar/2025-11', TODAY)).toBe('Poya & days · November 2025')
    expect(locationLabel('/nope', TODAY)).toBe('')
  })
})
