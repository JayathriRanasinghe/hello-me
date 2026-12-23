import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BackupError, eraseThisDevice, restoreBackup } from './backup'
import { onLocalChange } from './changes'
import { db } from './db'
import { dayRepo, emptyDayPage } from './repositories'

const NOW = Date.parse('2026-12-23T10:00:00Z')
const file = (data: unknown) => new Blob([typeof data === 'string' ? data : JSON.stringify(data)])
const day = (date: string, entry: string, updatedAt: string) => ({ ...emptyDayPage(date), entry, updatedAt })

beforeEach(async () => {
  await db.delete()
  await db.open()
})
afterEach(() => localStorage.clear())

describe('restoreBackup', () => {
  it('adds missing entries, keeps newer ones on the device, skips unreadable ones', async () => {
    await db.days.put(day('2026-12-02', 'newer here', '2026-12-20T10:00:00Z'))
    const changed = vi.fn()
    const off = onLocalChange(changed)
    const result = await restoreBackup(
      file({
        version: 1,
        days: [
          day('2026-12-01', 'from backup', '2026-12-01T10:00:00Z'),
          day('2026-12-02', 'older in backup', '2026-12-02T10:00:00Z'),
          { date: 'nope' },
        ],
        vision: [],
        letters: [],
      }),
      NOW,
    )
    off()
    expect(result).toEqual({ restored: 1, unchanged: 1, skipped: 1 })
    expect((await db.days.get('2026-12-01'))?.entry).toBe('from backup')
    expect((await db.days.get('2026-12-02'))?.entry).toBe('newer here')
    expect(changed).toHaveBeenCalledOnce()
  })

  it('refuses files that are not backups', async () => {
    await expect(restoreBackup(file('not json'))).rejects.toBeInstanceOf(BackupError)
    await expect(restoreBackup(file({ hello: 1 }))).rejects.toBeInstanceOf(BackupError)
    await expect(restoreBackup(file({ version: 1, days: [] }))).rejects.toThrow(/empty/)
    await expect(restoreBackup(file({ version: 2, days: [] }))).rejects.toThrow(/newer version/)
  })
})

describe('eraseThisDevice', () => {
  it('deletes the journal and Hello, Me preferences, and nothing else', async () => {
    await dayRepo.save({ ...emptyDayPage('2026-12-01'), entry: 'secret' })
    localStorage.setItem('hello-me:appearance', '{}')
    localStorage.setItem('other-site', 'keep')
    await eraseThisDevice()
    await db.open()
    expect(await db.days.count()).toBe(0)
    expect(localStorage.getItem('hello-me:appearance')).toBeNull()
    expect(localStorage.getItem('other-site')).toBe('keep')
  })
})
