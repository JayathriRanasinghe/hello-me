import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from './db'
import { dayRepo, emptyDayPage, letterRepo, settingsRepo, visionRepo } from './repositories'
import { DataValidationError } from './validate'

function page(date: string) {
  const { updatedAt: _u, deleted: _d, ...rest } = emptyDayPage(date)
  return rest
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T04:30:00Z')) // 10:00 in Colombo
})

afterEach(() => {
  vi.useRealTimers()
})

describe('dayRepo', () => {
  it('saves and reads a page, stamping updatedAt and deleted=false', async () => {
    const saved = await dayRepo.save({ ...page('2026-12-18'), entry: '  a quiet morning  ' })
    expect(saved.updatedAt).toBe('2026-12-18T10:00:00.000+05:30')
    expect(saved.deleted).toBe(false)
    expect(saved.entry).toBe('  a quiet morning  ') // free text is never trimmed
    expect(await dayRepo.get('2026-12-18')).toEqual(saved)
    expect(await dayRepo.get('2026-12-19')).toBeUndefined()
  })

  it('update creates a missing page from emptyDayPage and merges patches', async () => {
    const created = await dayRepo.update('2026-12-18', { entry: 'hello' })
    expect(created).toMatchObject({ ...page('2026-12-18'), entry: 'hello', deleted: false })
    vi.setSystemTime(new Date('2026-12-18T05:00:00Z'))
    const merged = await dayRepo.update('2026-12-18', { mood: 4, grateful: ['tea', '', ''] })
    expect(merged).toMatchObject({ entry: 'hello', mood: 4, grateful: ['tea', '', ''] })
    expect(merged.updatedAt).toBe('2026-12-18T10:30:00.000+05:30')
    expect(await dayRepo.get('2026-12-18')).toEqual(merged)
  })

  it('update with a no-op patch does not write', async () => {
    const first = await dayRepo.update('2026-12-18', { entry: 'same', tags: ['Tea'] })
    vi.setSystemTime(new Date('2026-12-18T06:00:00Z'))
    const again = await dayRepo.update('2026-12-18', { entry: 'same', tags: [' tea '], mood: undefined })
    expect(again.updatedAt).toBe(first.updatedAt)
    expect((await db.days.get('2026-12-18'))!.updatedAt).toBe(first.updatedAt)
  })

  it('a no-op update on a missing day does not create a record', async () => {
    const result = await dayRepo.update('2026-12-18', { entry: '' })
    expect(result).toEqual(emptyDayPage('2026-12-18'))
    expect(await db.days.count()).toBe(0)
  })

  it('remove tombstones; reads skip it; update revives from a blank page', async () => {
    await dayRepo.update('2026-12-18', { entry: 'secret', mood: 2 })
    vi.setSystemTime(new Date('2026-12-18T07:00:00Z'))
    await dayRepo.remove('2026-12-18')
    const raw = await db.days.get('2026-12-18')
    expect(raw).toMatchObject({ deleted: true, updatedAt: '2026-12-18T12:30:00.000+05:30' })
    expect(await dayRepo.get('2026-12-18')).toBeUndefined()
    expect(await dayRepo.listMonth('2026-12')).toEqual([])
    const revived = await dayRepo.update('2026-12-18', { entry: 'new' })
    expect(revived).toMatchObject({ entry: 'new', mood: null, deleted: false })
  })

  it('listMonth returns only that month, ascending, without tombstones', async () => {
    for (const d of ['2026-12-31', '2026-12-01', '2027-01-01', '2026-11-30', '2026-12-15', '2026-12-10'])
      await dayRepo.update(d, { entry: d })
    await dayRepo.remove('2026-12-10')
    const dates = (await dayRepo.listMonth('2026-12')).map((p) => p.date)
    expect(dates).toEqual(['2026-12-01', '2026-12-15', '2026-12-31'])
    expect((await dayRepo.listMonth('2027-01')).map((p) => p.date)).toEqual(['2027-01-01'])
  })

  it('normalises tags: trimmed, lower-cased, de-duplicated, max 12 of max 32 chars', async () => {
    const many = Array.from({ length: 20 }, (_, i) => `Tag${i}`)
    const saved = await dayRepo.update('2026-12-18', {
      tags: ['  Family ', 'family', '', '   ', 'x'.repeat(40), ...many],
    })
    expect(saved.tags).toHaveLength(12)
    expect(saved.tags.slice(0, 3)).toEqual(['family', 'x'.repeat(32), 'tag0'])
  })

  it('validates dates, mood and grateful', async () => {
    await expect(dayRepo.update('2026-02-30', {})).rejects.toThrow(DataValidationError)
    await expect(dayRepo.get('yesterday')).rejects.toThrow(DataValidationError)
    await expect(dayRepo.update('2026-12-18', { mood: 6 as never })).rejects.toThrow(DataValidationError)
    await expect(dayRepo.update('2026-12-18', { mood: 0 as never })).rejects.toThrow(DataValidationError)
    await expect(dayRepo.update('2026-12-18', { grateful: ['a', 'b'] as never })).rejects.toThrow(
      DataValidationError,
    )
    await expect(dayRepo.listMonth('2026-13')).rejects.toThrow(DataValidationError)
    expect(await db.days.count()).toBe(0)
  })

  it('update ignores a conflicting date in the patch', async () => {
    const saved = await dayRepo.update('2026-12-18', { date: '2026-12-19', entry: 'x' })
    expect(saved.date).toBe('2026-12-18')
    expect(await dayRepo.get('2026-12-19')).toBeUndefined()
  })
})

describe('dayRepo.goodThingsBefore', () => {
  it('lists earlier good things, newest first, skipping empty lines and later days', async () => {
    await dayRepo.save({ ...page('2026-12-01'), grateful: ['tea', ' ', 'rain'] })
    await dayRepo.save({ ...page('2026-12-05'), grateful: ['a call', '', ''] })
    await dayRepo.save({ ...page('2026-12-09'), grateful: ['too late', '', ''] })
    expect(await dayRepo.goodThingsBefore('2026-12-09')).toEqual([
      { date: '2026-12-05', text: 'a call' },
      { date: '2026-12-01', text: 'tea' },
      { date: '2026-12-01', text: 'rain' },
    ])
  })
})

describe('visionRepo', () => {
  it('marks a dream done and keeps it done through later edits', async () => {
    const a = await visionRepo.save({ year: 2027, category: 'travel', text: 'Ella', photoId: null })
    expect(a.done).toBe(false)
    await visionRepo.save({ ...a, done: true })
    const edited = await visionRepo.save({
      id: a.id,
      year: 2027,
      category: 'travel',
      text: 'Ella rock',
      photoId: null,
    })
    expect(edited.done).toBe(true)
    expect((await visionRepo.list(2027))[0]).toMatchObject({ text: 'Ella rock', done: true })
  })

  it('puts new items last in their year and lists by order', async () => {
    const a = await visionRepo.save({ year: 2027, category: 'travel', text: 'Ella', photoId: null })
    const b = await visionRepo.save({ year: 2027, category: 'health', text: 'Swim', photoId: null })
    await visionRepo.save({ year: 2026, category: 'home', text: 'Paint', photoId: null })
    expect([a.order, b.order]).toEqual([0, 1])
    await visionRepo.save({ ...a, order: 5 })
    expect((await visionRepo.list(2027)).map((v) => v.text)).toEqual(['Swim', 'Ella'])
    const c = await visionRepo.save({ year: 2027, category: 'mind', text: 'Read', photoId: null })
    expect(c.order).toBe(6)
  })

  it('tombstones removed items', async () => {
    const a = await visionRepo.save({ year: 2027, category: 'travel', text: 'Ella', photoId: null })
    await visionRepo.remove(a.id)
    expect(await visionRepo.list(2027)).toEqual([])
    expect(await db.vision.get(a.id)).toMatchObject({ deleted: true })
  })

  it('rejects unknown categories', async () => {
    await expect(
      visionRepo.save({ year: 2027, category: 'fame' as never, text: 'x', photoId: null }),
    ).rejects.toThrow(DataValidationError)
  })
})

describe('letterRepo', () => {
  it('lists newest writtenOn first and tombstones on remove', async () => {
    const old = await letterRepo.save({
      kind: 'past',
      title: 'To me, 2021',
      body: 'hi',
      writtenOn: '2026-01-02',
      opensOn: null,
    })
    const fut = await letterRepo.save({
      kind: 'future',
      title: 'To me, 2027',
      body: 'see you',
      writtenOn: '2026-12-18',
      opensOn: '2027-12-18',
    })
    expect((await letterRepo.list()).map((l) => l.id)).toEqual([fut.id, old.id])
    await letterRepo.remove(old.id)
    expect((await letterRepo.list()).map((l) => l.id)).toEqual([fut.id])
  })

  it('requires an open date for future letters and clears it for past ones', async () => {
    await expect(
      letterRepo.save({ kind: 'future', title: '', body: '', writtenOn: '2026-12-18', opensOn: null }),
    ).rejects.toThrow(DataValidationError)
    const past = await letterRepo.save({
      kind: 'past',
      title: '',
      body: '',
      writtenOn: '2026-12-18',
      opensOn: '2027-01-01',
    })
    expect(past.opensOn).toBeNull()
  })
})

describe('settingsRepo', () => {
  it('returns defaults without writing', async () => {
    expect(await settingsRepo.get()).toEqual({
      id: 'me',
      ownerName: '',
      poyaReminders: true,
      updatedAt: '',
      deleted: false,
    })
    expect(await db.settings.count()).toBe(0)
  })

  it('merges updates and skips no-op writes', async () => {
    const s = await settingsRepo.update({ ownerName: 'Ama' })
    expect(s).toMatchObject({ id: 'me', ownerName: 'Ama', poyaReminders: true, deleted: false })
    vi.setSystemTime(new Date('2026-12-18T08:00:00Z'))
    const same = await settingsRepo.update({ ownerName: 'Ama' })
    expect(same.updatedAt).toBe(s.updatedAt)
    const off = await settingsRepo.update({ poyaReminders: false })
    expect(off).toMatchObject({ ownerName: 'Ama', poyaReminders: false })
    expect(await settingsRepo.get()).toEqual(off)
  })
})
