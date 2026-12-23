/**
 * Backups, erasing this device, and asking the browser to keep our data.
 *
 * A backup is the JSON from exportAll(). Restoring merges it in with the same newest-edit-wins rule as
 * sync, so restoring an old backup never overwrites newer writing, and every record is checked first
 * (see records.ts).
 */
import type { Table } from 'dexie'
import { emitLocalChange } from './changes'
import { db } from './db'
import { exportAll, exportMarkdown } from './export'
import type { Syncable } from './models'
import { sanitizeRecord, type RecordKind } from './records'

function instant(ts: string): number {
  const ms = Date.parse(ts)
  return Number.isNaN(ms) ? Number.NEGATIVE_INFINITY : ms
}

/** Bigger than any real journal; stops someone picking the wrong (huge) file. */
export const MAX_BACKUP_BYTES = 50 * 1024 * 1024

export class BackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupError'
  }
}

export interface RestoreResult {
  /** Records added or replaced with a newer version from the backup. */
  restored: number
  /** Records the device already had in the same or a newer version. */
  unchanged: number
  /** Records in the file that couldn't be read. */
  skipped: number
}

function saveFile(name: string, type: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function stampForName(): string {
  return new Date().toISOString().slice(0, 10)
}

/** Downloads everything (photos excepted) as a JSON file that can be restored later. */
export async function downloadBackup(): Promise<void> {
  const data = await exportAll()
  saveFile(`hello-me-backup-${stampForName()}.json`, 'application/json', JSON.stringify(data, null, 2))
}

/** Downloads a readable copy (Markdown). Can't be restored. */
export async function downloadMarkdown(): Promise<void> {
  saveFile(`hello-me-${stampForName()}.md`, 'text/markdown', await exportMarkdown())
}

/** Merges a backup file into this device. Newer versions on the device are kept. */
export async function restoreBackup(file: Blob, nowMs: number = Date.now()): Promise<RestoreResult> {
  if (file.size > MAX_BACKUP_BYTES) throw new BackupError('That file is too big to be a Hello, Me backup.')
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new BackupError("That file isn't a Hello, Me backup (it isn't JSON).")
  }
  if (!data || typeof data !== 'object') throw new BackupError("That file isn't a Hello, Me backup.")
  const backup = data as Record<string, unknown>
  if (backup.version !== 1) {
    throw new BackupError(
      typeof backup.version === 'number' && backup.version > 1
        ? 'This backup was made by a newer version of Hello, Me. Update the app and try again.'
        : "That file isn't a Hello, Me backup.",
    )
  }
  const list = (v: unknown) => (Array.isArray(v) ? v : [])
  const groups: [RecordKind, unknown[], Table, string][] = [
    ['day', list(backup.days), db.days, 'date'],
    ['vision', list(backup.vision), db.vision, 'id'],
    ['letter', list(backup.letters), db.letters, 'id'],
    ['settings', backup.settings ? [backup.settings] : [], db.settings, 'id'],
  ]
  if (groups.every(([, records]) => records.length === 0)) {
    throw new BackupError("That file isn't a Hello, Me backup, or it's empty.")
  }

  const result: RestoreResult = { restored: 0, unchanged: 0, skipped: 0 }
  await db.transaction('rw', [db.days, db.vision, db.letters, db.settings], async () => {
    for (const [kind, raw, table, keyField] of groups) {
      const incoming: Syncable[] = []
      for (const r of raw) {
        const record = sanitizeRecord(kind, r, nowMs)
        if (record) incoming.push(record)
        else result.skipped++
      }
      const t = table as unknown as Table<Syncable, string>
      const keys = incoming.map((r) => String((r as unknown as Record<string, unknown>)[keyField]))
      const current = await t.bulkGet(keys)
      const winners = incoming.filter((r, i) => {
        const c = current[i]
        const newer = !c || instant(c.updatedAt) < instant(r.updatedAt)
        if (!newer) result.unchanged++
        return newer
      })
      if (winners.length) await t.bulkPut(winners)
      result.restored += winners.length
    }
  })
  // Restored records are local changes: let sync carry them to Drive.
  if (result.restored > 0) emitLocalChange()
  return result
}

/** Deletes the whole journal and every Hello, Me preference from this browser. Can't be undone. */
export async function eraseThisDevice(): Promise<void> {
  db.close()
  await db.delete()
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('hello-me:')) localStorage.removeItem(key)
  } catch {
    // Storage blocked: nothing stored there either.
  }
}

/**
 * Asks the browser not to clear our storage when space runs low or the site goes unused. Chrome and Edge
 * decide silently; Firefox may ask the person. Safari mostly ignores it, which is why the app also suggests
 * adding it to the Home Screen there. Returns whether storage is persistent.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  const storage = typeof navigator === 'undefined' ? undefined : navigator.storage
  if (!storage?.persist) return false
  try {
    if (await storage.persisted()) return true
    return await storage.persist()
  } catch {
    return false
  }
}
