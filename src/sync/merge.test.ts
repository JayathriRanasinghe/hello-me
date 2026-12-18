import { describe, expect, it } from 'vitest'
import { instant, mergeRecords } from './merge'

interface Rec {
  id: string
  text: string
  updatedAt: string
  deleted: boolean
}

const rec = (id: string, updatedAt: string, text = id, deleted = false): Rec => ({
  id,
  text,
  updatedAt,
  deleted,
})
const keyOf = (r: Rec) => r.id

describe('instant', () => {
  it('compares timestamps with different offsets as instants', () => {
    expect(instant('2026-12-18T10:00:00+05:30')).toBe(instant('2026-12-18T04:30:00Z'))
    expect(instant('2026-12-18T10:00:00+05:30')).toBeLessThan(instant('2026-12-18T05:00:00Z'))
  })
  it('sorts empty or invalid timestamps first', () => {
    expect(instant('')).toBe(Number.NEGATIVE_INFINITY)
    expect(instant('nope')).toBe(Number.NEGATIVE_INFINITY)
  })
})

describe('mergeRecords', () => {
  it('returns nothing to do for two empty sides', () => {
    expect(mergeRecords<Rec>([], [], keyOf)).toEqual({ merged: [], toWriteLocal: [], changedRemote: false })
  })

  it('uploads local-only records', () => {
    const a = rec('a', '2026-12-18T10:00:00Z')
    const r = mergeRecords([a], [], keyOf)
    expect(r.merged).toEqual([a])
    expect(r.toWriteLocal).toEqual([])
    expect(r.changedRemote).toBe(true)
  })

  it('pulls remote-only records', () => {
    const a = rec('a', '2026-12-18T10:00:00Z')
    const r = mergeRecords([], [a], keyOf)
    expect(r.merged).toEqual([a])
    expect(r.toWriteLocal).toEqual([a])
    expect(r.changedRemote).toBe(false)
  })

  it('keeps the newer local record and marks remote changed', () => {
    const local = rec('a', '2026-12-18T11:00:00Z', 'new')
    const remote = rec('a', '2026-12-18T10:00:00Z', 'old')
    const r = mergeRecords([local], [remote], keyOf)
    expect(r.merged).toEqual([local])
    expect(r.toWriteLocal).toEqual([])
    expect(r.changedRemote).toBe(true)
  })

  it('takes the newer remote record', () => {
    const local = rec('a', '2026-12-18T10:00:00Z', 'old')
    const remote = rec('a', '2026-12-18T11:00:00Z', 'new')
    const r = mergeRecords([local], [remote], keyOf)
    expect(r.merged).toEqual([remote])
    expect(r.toWriteLocal).toEqual([remote])
    expect(r.changedRemote).toBe(false)
  })

  it('compares across offsets: +05:30 local time can be older than a UTC time with a smaller clock reading', () => {
    const local = rec('a', '2026-12-18T15:00:00+05:30', 'local') // 09:30Z
    const remote = rec('a', '2026-12-18T10:00:00Z', 'remote')
    const r = mergeRecords([local], [remote], keyOf)
    expect(r.merged[0].text).toBe('remote')
    expect(r.toWriteLocal).toEqual([remote])
  })

  it('keeps local on a tie and does not upload', () => {
    const local = rec('a', '2026-12-18T10:00:00Z', 'local')
    const remote = rec('a', '2026-12-18T15:30:00+05:30', 'remote') // same instant
    const r = mergeRecords([local], [remote], keyOf)
    expect(r.merged).toEqual([local])
    expect(r.toWriteLocal).toEqual([])
    expect(r.changedRemote).toBe(false)
  })

  it('a newer tombstone beats an older edit, both ways', () => {
    const edit = rec('a', '2026-12-18T10:00:00Z', 'edit')
    const tomb = rec('a', '2026-12-18T11:00:00Z', 'edit', true)
    const pulled = mergeRecords([edit], [tomb], keyOf)
    expect(pulled.merged).toEqual([tomb])
    expect(pulled.toWriteLocal).toEqual([tomb])
    const pushed = mergeRecords([tomb], [edit], keyOf)
    expect(pushed.merged).toEqual([tomb])
    expect(pushed.changedRemote).toBe(true)
  })

  it('a newer edit beats an older tombstone (undelete)', () => {
    const tomb = rec('a', '2026-12-18T10:00:00Z', 'x', true)
    const edit = rec('a', '2026-12-18T12:00:00Z', 'back')
    const r = mergeRecords([tomb], [edit], keyOf)
    expect(r.merged).toEqual([edit])
    expect(r.toWriteLocal).toEqual([edit])
  })

  it('keeps tombstones in the merged set', () => {
    const tomb = rec('a', '2026-12-18T10:00:00Z', '', true)
    const r = mergeRecords([tomb], [tomb], keyOf)
    expect(r.merged).toEqual([tomb])
    expect(r.changedRemote).toBe(false)
  })

  it('is a no-op when both sides are identical', () => {
    const records = [rec('a', '2026-12-18T10:00:00Z'), rec('b', '2026-12-18T10:00:00Z')]
    const r = mergeRecords(records, structuredClone(records), keyOf)
    expect(r.toWriteLocal).toEqual([])
    expect(r.changedRemote).toBe(false)
    expect(r.merged).toHaveLength(2)
  })

  it('handles a mix of keys and returns them sorted', () => {
    const local = [rec('c', '2026-12-18T10:00:00Z'), rec('a', '2026-12-18T09:00:00Z', 'a-old')]
    const remote = [rec('b', '2026-12-18T10:00:00Z'), rec('a', '2026-12-18T12:00:00Z', 'a-new')]
    const r = mergeRecords(local, remote, keyOf)
    expect(r.merged.map((x) => `${x.id}:${x.text}`)).toEqual(['a:a-new', 'b:b', 'c:c'])
    expect(r.toWriteLocal.map((x) => x.id)).toEqual(['a', 'b'])
    expect(r.changedRemote).toBe(true)
  })

  it('collapses duplicate keys on one side to the newest', () => {
    const remote = [rec('a', '2026-12-18T10:00:00Z', 'old'), rec('a', '2026-12-18T11:00:00Z', 'new')]
    const r = mergeRecords([], remote, keyOf)
    expect(r.merged).toEqual([remote[1]])
  })

  it('a record with a valid timestamp beats one with none', () => {
    const r = mergeRecords([rec('a', '')], [rec('a', '2026-12-18T10:00:00Z', 'remote')], keyOf)
    expect(r.merged[0].text).toBe('remote')
  })
})
