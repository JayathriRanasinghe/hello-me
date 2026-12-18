import { beforeEach, describe, expect, it, vi } from 'vitest'
import { onLocalChange } from './changes'
import { db } from './db'
import { dayRepo, emptyDayPage, letterRepo, settingsRepo, visionRepo } from './repositories'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('onLocalChange', () => {
  it('fires after repository writes', async () => {
    const listener = vi.fn()
    const off = onLocalChange(listener)
    await dayRepo.update('2026-12-18', { entry: 'hi' })
    expect(listener).toHaveBeenCalledTimes(1)
    await dayRepo.remove('2026-12-18')
    const v = await visionRepo.save({ year: 2027, category: 'travel', text: 'Ella', photoId: null })
    await visionRepo.remove(v.id)
    await letterRepo.save({ kind: 'past', title: '', body: 'x', writtenOn: '2026-12-18', opensOn: null })
    await settingsRepo.update({ ownerName: 'Ama' })
    expect(listener).toHaveBeenCalledTimes(6)
    off()
    await dayRepo.update('2026-12-19', { entry: 'later' })
    expect(listener).toHaveBeenCalledTimes(6)
  })

  it('does not fire for no-op updates', async () => {
    await dayRepo.update('2026-12-18', { entry: 'hi' })
    const listener = vi.fn()
    const off = onLocalChange(listener)
    await dayRepo.update('2026-12-18', { entry: 'hi' })
    await settingsRepo.update({})
    expect(listener).not.toHaveBeenCalled()
    off()
  })

  it('does not fire for direct db writes (the sync engine)', async () => {
    const listener = vi.fn()
    const off = onLocalChange(listener)
    await db.days.put({
      ...emptyDayPage('2026-12-18'),
      entry: 'from drive',
      updatedAt: '2026-12-18T10:00:00+05:30',
    })
    await db.settings.put({ id: 'me', ownerName: 'X', poyaReminders: false, updatedAt: 'x', deleted: false })
    expect(listener).not.toHaveBeenCalled()
    off()
  })

  it('isolates a throwing listener', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const good = vi.fn()
    const off1 = onLocalChange(() => {
      throw new Error('boom')
    })
    const off2 = onLocalChange(good)
    await expect(dayRepo.update('2026-12-18', { entry: 'hi' })).resolves.toBeTruthy()
    expect(good).toHaveBeenCalledTimes(1)
    off1()
    off2()
    spy.mockRestore()
  })
})
