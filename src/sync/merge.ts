import type { Syncable } from '@/data'

export interface MergeResult<T> {
  /** One record per key: the winner. Sorted by key so the output is stable. */
  merged: T[]
  /** Remote winners that the local database does not have yet (new keys or newer versions). */
  toWriteLocal: T[]
  /** True when the merged set holds something the remote copy lacks, so it should be uploaded. */
  changedRemote: boolean
}

/** Milliseconds since epoch for an ISO timestamp with offset; unparseable values sort first. */
export function instant(ts: string | undefined | null): number {
  if (!ts) return Number.NEGATIVE_INFINITY
  const ms = Date.parse(ts)
  return Number.isNaN(ms) ? Number.NEGATIVE_INFINITY : ms
}

function byKey<T extends Syncable>(records: readonly T[], keyOf: (r: T) => string): Map<string, T> {
  const map = new Map<string, T>()
  for (const record of records) {
    const key = keyOf(record)
    const seen = map.get(key)
    // Duplicate keys on one side: keep the newest.
    if (!seen || instant(record.updatedAt) > instant(seen.updatedAt)) {
      map.set(key, record)
    }
  }
  return map
}

/**
 * Last-writer-wins merge per key. The later `updatedAt` (compared as an
 * instant, so offsets are respected) wins; on a tie the local record is kept.
 * Tombstones are ordinary records: a newer delete beats an older edit and a
 * newer edit beats an older delete. Tombstones stay in the merged set so the
 * deletion reaches every device.
 *
 * A tie never marks the remote as changed, even if the contents differ: that
 * keeps two devices from re-uploading forever over identical timestamps.
 */
export function mergeRecords<T extends Syncable>(
  local: readonly T[],
  remote: readonly T[],
  keyOf: (record: T) => string,
): MergeResult<T> {
  const localMap = byKey(local, keyOf)
  const remoteMap = byKey(remote, keyOf)
  const keys = [...new Set([...localMap.keys(), ...remoteMap.keys()])].sort()

  const merged: T[] = []
  const toWriteLocal: T[] = []
  let changedRemote = false

  for (const key of keys) {
    const l = localMap.get(key)
    const r = remoteMap.get(key)
    if (l && !r) {
      merged.push(l)
      changedRemote = true
    } else if (r && !l) {
      merged.push(r)
      toWriteLocal.push(r)
    } else if (l && r) {
      const lt = instant(l.updatedAt)
      const rt = instant(r.updatedAt)
      if (rt > lt) {
        merged.push(r)
        toWriteLocal.push(r)
      } else {
        merged.push(l)
        if (lt > rt) changedRemote = true
      }
    }
  }

  return { merged, toWriteLocal, changedRemote }
}
