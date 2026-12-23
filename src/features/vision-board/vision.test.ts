import { describe, expect, it } from 'vitest'
import type { VisionItem } from '@/data/models'
import { nextOrder, parseYear, sheetCount, splitBoard, tileLook } from './vision'

const item = (order: number): VisionItem => ({
  id: `id-${order}`,
  year: 2027,
  category: 'travel',
  text: `dream ${order}`,
  photoId: null,
  order,
  updatedAt: '',
  deleted: false,
})

describe('parseYear', () => {
  it('accepts 4-digit years in 2000–2100', () => {
    expect(parseYear('2027')).toBe(2027)
    expect(parseYear('2000')).toBe(2000)
    expect(parseYear('2100')).toBe(2100)
  })
  it('rejects everything else', () => {
    for (const bad of [undefined, '', '1999', '2101', '27', '20270', 'abcd', '2027a', ' 2027']) {
      expect(parseYear(bad)).toBeNull()
    }
  })
})

describe('splitBoard', () => {
  it('puts the first three by order on the left, the rest on the right', () => {
    const items = [item(4), item(0), item(2), item(1), item(3)]
    const { left, right } = splitBoard(items)
    expect(left.map((i) => i.order)).toEqual([0, 1, 2])
    expect(right.map((i) => i.order)).toEqual([3, 4])
  })
  it('shows six per sheet and puts the rest on later sheets', () => {
    const items = Array.from({ length: 9 }, (_, i) => item(i))
    const first = splitBoard(items, 0)
    expect(first.left.length + first.right.length).toBe(6)
    const second = splitBoard(items, 1)
    expect(second.left.map((i) => i.order)).toEqual([6, 7, 8])
    expect(second.right).toEqual([])
  })
  it('counts sheets, with at least one', () => {
    expect(sheetCount(0)).toBe(1)
    expect(sheetCount(6)).toBe(1)
    expect(sheetCount(7)).toBe(2)
    expect(sheetCount(13)).toBe(3)
  })
  it('handles an empty board', () => {
    expect(splitBoard([])).toEqual({ left: [], right: [] })
  })
})

describe('nextOrder', () => {
  it('is 0 for an empty board and max+1 otherwise', () => {
    expect(nextOrder([])).toBe(0)
    expect(nextOrder([item(0), item(5), item(2)])).toBe(6)
  })
})

describe('tileLook', () => {
  it('is deterministic and wraps around', () => {
    expect(tileLook(0)).toEqual(tileLook(6))
    expect(tileLook(1).tilt).not.toBe(tileLook(0).tilt)
  })
})
