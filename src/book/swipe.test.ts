import { afterEach, describe, expect, it } from 'vitest'
import { classifySwipe, scrollRoom, scrollWins, SWIPE_MAX_MS, SWIPE_MIN_DISTANCE } from './swipe'

describe('classifySwipe', () => {
  it('swipe up turns to the next page, swipe down to the previous one', () => {
    expect(classifySwipe({ dx: 0, dy: -80, ms: 200 })).toBe('next')
    expect(classifySwipe({ dx: 10, dy: 120, ms: 300 })).toBe('prev')
  })

  it('ignores short moves', () => {
    expect(classifySwipe({ dx: 0, dy: -(SWIPE_MIN_DISTANCE - 1), ms: 100 })).toBeNull()
    expect(classifySwipe({ dx: 0, dy: SWIPE_MIN_DISTANCE, ms: 100 })).toBe('prev')
  })

  it('ignores mostly horizontal or diagonal moves', () => {
    expect(classifySwipe({ dx: 200, dy: -80, ms: 200 })).toBeNull()
    expect(classifySwipe({ dx: -70, dy: 90, ms: 200 })).toBeNull()
    expect(classifySwipe({ dx: 40, dy: -90, ms: 200 })).toBe('next')
  })

  it('ignores slow drags and nonsense', () => {
    expect(classifySwipe({ dx: 0, dy: -200, ms: SWIPE_MAX_MS + 1 })).toBeNull()
    expect(classifySwipe({ dx: 0, dy: -200, ms: -5 })).toBeNull()
    expect(classifySwipe({ dx: Number.NaN, dy: -200, ms: 100 })).toBeNull()
  })
})

describe('scrollRoom', () => {
  afterEach(() => document.body.replaceChildren())

  function scroller(scrollTop: number, clientHeight = 100, scrollHeight = 300) {
    const el = document.createElement('div')
    el.style.overflowY = 'auto'
    Object.defineProperty(el, 'clientHeight', { value: clientHeight })
    Object.defineProperty(el, 'scrollHeight', { value: scrollHeight })
    el.scrollTop = scrollTop
    return el
  }

  it('finds room to scroll in an ancestor of the target', () => {
    const boundary = document.createElement('div')
    const list = scroller(0)
    const item = document.createElement('p')
    list.append(item)
    boundary.append(list)
    document.body.append(boundary)
    expect(scrollRoom(item, boundary)).toEqual({ up: false, down: true })
    list.scrollTop = 200
    expect(scrollRoom(item, boundary)).toEqual({ up: true, down: false })
    list.scrollTop = 50
    expect(scrollRoom(item, boundary)).toEqual({ up: true, down: true })
  })

  it('ignores overflow-hidden and non-overflowing elements, and stops at the boundary', () => {
    const outer = scroller(50)
    const boundary = document.createElement('div')
    const fits = scroller(0, 100, 100)
    const hidden = scroller(10)
    hidden.style.overflowY = 'hidden'
    const item = document.createElement('p')
    fits.append(item)
    hidden.append(fits)
    boundary.append(hidden)
    outer.append(boundary)
    document.body.append(outer)
    expect(scrollRoom(item, boundary)).toEqual({ up: false, down: false })
    expect(scrollRoom(null, boundary)).toEqual({ up: false, down: false })
  })

  it('a turn loses to a scroll that is still possible in its direction', () => {
    expect(scrollWins('next', { up: false, down: true })).toBe(true)
    expect(scrollWins('prev', { up: false, down: true })).toBe(false)
    expect(scrollWins('prev', { up: true, down: false })).toBe(true)
  })
})
