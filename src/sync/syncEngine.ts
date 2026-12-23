/**
 * One sync pass between the on-device database and the hidden Drive
 * appDataFolder. Every group (a month of day pages, vision, letters,
 * settings) is one JSON file: download it, merge with the local records
 * (tombstones included), write remote winners locally without touching
 * updatedAt, and upload when the merged set has something Drive lacks.
 *
 * The database and the Drive client are parameters so tests can run two
 * "devices" against one fake Drive.
 */
import type { Table } from 'dexie'
import type { HelloMeDB } from '@/data/db'
import type { Syncable } from '@/data'
import { sanitizeRecord, type RecordKind } from '@/data/records'
import type { DriveClient, DriveFile } from './driveClient'
import { instant, mergeRecords } from './merge'

export const FILE_FORMAT_VERSION = 1

export interface DriveFileBody<T = unknown> {
  version: number
  records: T[]
}

export const META_DRIVE_FILE_IDS = 'driveFileIds'
export const META_LAST_SYNC_AT = 'lastSyncAt'
export const META_GROUP_STATE = 'syncGroupState'

/** What we knew about a group after its last successful sync; lets us skip unchanged groups. */
interface GroupState {
  fileId: string
  modifiedTime: string
  fingerprint: string
}

export interface SyncDeps {
  db: HelloMeDB
  drive: DriveClient
  now?: () => Date
}

export interface SyncResult {
  lastSyncAt: string
  /** File names uploaded (created or updated). */
  uploaded: string[]
  /** Number of records written to the local database. */
  pulled: number
  /** Groups skipped because nothing changed on either side. */
  skipped: string[]
}

export class SyncFormatError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SyncFormatError'
  }
}

const MONTH_FILE = /^days-(\d{4}-\d{2})\.json$/

export function monthFileName(month: string): string {
  return `days-${month}.json`
}

// A Dexie table of syncable records keyed by a string.
type SyncTable = Table<Syncable, string>

interface Group {
  fileName: string
  kind: RecordKind
  table: SyncTable
  keyOf: (record: Syncable) => string
  readLocal: () => Promise<Syncable[]>
}

function key(field: string) {
  return (record: Syncable) => String((record as unknown as Record<string, unknown>)[field])
}

function groupsFor(db: HelloMeDB, months: Iterable<string>): Group[] {
  const days = db.days as unknown as SyncTable
  const groups: Group[] = [...months].sort().map((month) => ({
    fileName: monthFileName(month),
    kind: 'day' as const,
    table: days,
    keyOf: key('date'),
    readLocal: () => days.where('date').startsWith(`${month}-`).toArray(),
  }))
  for (const [fileName, kind, table, field] of [
    ['vision.json', 'vision', db.vision, 'id'],
    ['letters.json', 'letter', db.letters, 'id'],
    ['settings.json', 'settings', db.settings, 'id'],
  ] as const) {
    const t = table as unknown as SyncTable
    groups.push({ fileName, kind, table: t, keyOf: key(field), readLocal: () => t.toArray() })
  }
  return groups
}

/** Cheap, order-independent description of a set of records' versions. */
function fingerprint(records: readonly Syncable[], keyOf: (r: Syncable) => string): string {
  return records
    .map((r) => `${keyOf(r)}|${r.updatedAt}|${r.deleted ? 1 : 0}`)
    .sort()
    .join('\n')
}

function isRecord(value: unknown, keyField: (r: Syncable) => string): value is Syncable {
  if (!value || typeof value !== 'object') return false
  const r = value as Partial<Syncable>
  if (typeof r.updatedAt !== 'string' || typeof r.deleted !== 'boolean') return false
  const k = keyField(r as Syncable)
  return k !== 'undefined' && k !== 'null' && k !== ''
}

/** The file's records that pass the same checks as a local save (see data/records.ts); the rest are ignored. */
function parseBody(body: unknown, group: Group, nowMs: number): Syncable[] {
  if (!body || typeof body !== 'object') throw new SyncFormatError(`${group.fileName} is not a JSON object`)
  const { version, records } = body as Partial<DriveFileBody>
  if (typeof version !== 'number' || version > FILE_FORMAT_VERSION) {
    throw new SyncFormatError(
      `${group.fileName} was written by a newer version of Hello, Me. Update the app on this device to keep syncing.`,
    )
  }
  if (!Array.isArray(records)) throw new SyncFormatError(`${group.fileName} has no records list`)
  const out: Syncable[] = []
  for (const raw of records) {
    if (!isRecord(raw, group.keyOf)) continue
    const record = sanitizeRecord(group.kind, raw, nowMs)
    if (record) out.push(record)
    else console.warn(`Ignored a record in ${group.fileName} that could not be read`)
  }
  return out
}

async function readMeta<T>(db: HelloMeDB, k: string, fallback: T): Promise<T> {
  const row = await db.meta.get(k)
  return (row?.value as T | undefined) ?? fallback
}

/**
 * Writes remote winners locally, inside a transaction that re-checks each
 * key so an edit made while we were downloading is never overwritten by an
 * older remote version. Returns how many records were written.
 */
async function writeLocal(db: HelloMeDB, group: Group, winners: Syncable[]): Promise<number> {
  if (winners.length === 0) return 0
  return db.transaction('rw', group.table, async () => {
    const keys = winners.map(group.keyOf)
    const current = await group.table.bulkGet(keys)
    const fresh = winners.filter((w, i) => {
      const c = current[i]
      return !c || instant(c.updatedAt) < instant(w.updatedAt)
    })
    if (fresh.length) await group.table.bulkPut(fresh)
    return fresh.length
  })
}

/** Picks the file to keep when Drive holds several with the same name (two devices created it at once). */
function canonical(files: DriveFile[]): DriveFile {
  return [...files].sort(
    (a, b) => a.modifiedTime.localeCompare(b.modifiedTime) || a.id.localeCompare(b.id),
  )[0]
}

export async function syncOnce({ db, drive, now = () => new Date() }: SyncDeps): Promise<SyncResult> {
  const remoteFiles = await drive.listAppDataFiles()
  const byName = new Map<string, DriveFile[]>()
  for (const f of remoteFiles) byName.set(f.name, [...(byName.get(f.name) ?? []), f])

  const months = new Set<string>()
  for (const name of byName.keys()) {
    const m = MONTH_FILE.exec(name)
    if (m) months.add(m[1])
  }
  for (const date of await db.days.toCollection().primaryKeys()) {
    months.add(String(date).slice(0, 7))
  }

  const fileIds = await readMeta<Record<string, string>>(db, META_DRIVE_FILE_IDS, {})
  const groupState = await readMeta<Record<string, GroupState>>(db, META_GROUP_STATE, {})
  const result: SyncResult = { lastSyncAt: '', uploaded: [], pulled: 0, skipped: [] }

  for (const group of groupsFor(db, months)) {
    const files = byName.get(group.fileName) ?? []
    const main = files.length ? canonical(files) : undefined
    const duplicates = files.filter((f) => f !== main)
    const local = await group.readLocal()
    const localPrint = fingerprint(local, group.keyOf)
    const known = groupState[group.fileName]

    if (main) fileIds[group.fileName] = main.id
    else delete fileIds[group.fileName]

    if (
      main &&
      duplicates.length === 0 &&
      known &&
      known.fileId === main.id &&
      known.modifiedTime === main.modifiedTime &&
      known.fingerprint === localPrint
    ) {
      result.skipped.push(group.fileName)
      continue
    }

    let remote: Syncable[] = []
    for (const f of main ? [main, ...duplicates] : []) {
      remote = remote.concat(parseBody(await drive.downloadJson(f.id), group, now().getTime()))
    }

    const { merged, toWriteLocal, changedRemote } = mergeRecords(local, remote, group.keyOf)
    result.pulled += await writeLocal(db, group, toWriteLocal)

    let saved: DriveFile | undefined = main
    // Merging duplicates means the main file may lack records only a duplicate had.
    const mainLacks = duplicates.length > 0
    if (changedRemote || mainLacks) {
      const body: DriveFileBody = { version: FILE_FORMAT_VERSION, records: merged }
      saved = main ? await drive.updateJson(main.id, body) : await drive.createJson(group.fileName, body)
      result.uploaded.push(group.fileName)
      fileIds[group.fileName] = saved.id
    }
    for (const dup of duplicates) {
      await drive.deleteFile(dup.id).catch(() => {})
    }

    if (saved) {
      groupState[group.fileName] = {
        fileId: saved.id,
        modifiedTime: saved.modifiedTime,
        fingerprint: fingerprint(merged, group.keyOf),
      }
    } else {
      delete groupState[group.fileName]
    }
  }

  result.lastSyncAt = now().toISOString()
  await db.meta.bulkPut([
    { key: META_DRIVE_FILE_IDS, value: fileIds },
    { key: META_GROUP_STATE, value: groupState },
    { key: META_LAST_SYNC_AT, value: result.lastSyncAt },
  ])
  return result
}

/**
 * Wraps an async task so it never runs twice at once. A call made while it
 * runs schedules exactly one more run afterwards; every caller's promise
 * settles with the run that covers its request.
 */
export function coalesce<T>(task: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null
  let queued: Promise<T> | null = null

  const start = (): Promise<T> => {
    const run = task().finally(() => {
      if (running === run) running = null
    })
    running = run
    return run
  }

  return () => {
    if (!running) return start()
    if (!queued) {
      const after = running.then(
        () => undefined,
        () => undefined,
      )
      queued = after.then(() => {
        queued = null
        return start()
      })
    }
    return queued
  }
}
