import { afterEach, describe, expect, it } from 'vitest'
import { HelloMeDB } from '@/data/db'
import type { DayPage, Letter, Settings } from '@/data'
import { FakeDrive } from './testing/fakeDrive'
import { coalesce, META_DRIVE_FILE_IDS, META_LAST_SYNC_AT, syncOnce } from './syncEngine'

let n = 0
const opened: HelloMeDB[] = []
function device(): HelloMeDB {
  const d = new HelloMeDB(`sync-test-${++n}-${Math.random().toString(36).slice(2)}`)
  opened.push(d)
  return d
}

afterEach(async () => {
  for (const d of opened.splice(0)) await d.delete()
})

function day(date: string, entry: string, updatedAt: string, deleted = false): DayPage {
  return {
    date,
    entry,
    mood: null,
    weather: '',
    place: '',
    grateful: ['', '', ''],
    thankYou: '',
    prompt: '',
    answer: '',
    tags: [],
    updatedAt,
    deleted,
  }
}

function letter(id: string, body: string, updatedAt: string): Letter {
  return {
    id,
    kind: 'past',
    title: 'To me',
    body,
    writtenOn: '2026-12-01',
    opensOn: null,
    updatedAt,
    deleted: false,
  }
}

describe('syncOnce', () => {
  it('ignores unreadable remote records and pulls future timestamps back to now', async () => {
    const drive = new FakeDrive()
    drive.put('days-2026-12.json', {
      version: 1,
      records: [
        { ...day('2026-12-01', 'ok', '2026-12-01T10:00:00Z') },
        { ...day('2026-12-02', 'broken', '2026-12-01T10:00:00Z'), entry: { not: 'text' } },
        day('2026-12-03', 'from the future', '2099-01-01T00:00:00Z'),
      ],
    })
    const a = device()
    const now = new Date('2026-12-23T10:00:00Z')
    await syncOnce({ db: a, drive: drive.client(), now: () => now })
    expect((await a.days.get('2026-12-01'))?.entry).toBe('ok')
    expect(await a.days.get('2026-12-02')).toBeUndefined()
    expect((await a.days.get('2026-12-03'))?.updatedAt).toBe(now.toISOString())
  })

  it('uploads local records into month files and the fixed files', async () => {
    const drive = new FakeDrive()
    const a = device()
    await a.days.bulkPut([
      day('2026-12-01', 'dec', '2026-12-01T10:00:00+05:30'),
      day('2026-11-30', 'nov', '2026-11-30T10:00:00Z'),
    ])
    await a.letters.put(letter('l1', 'hello', '2026-12-01T10:00:00Z'))
    const settings: Settings = {
      id: 'me',
      ownerName: 'Me',
      poyaReminders: true,
      updatedAt: '2026-12-01T10:00:00Z',
      deleted: false,
    }
    await a.settings.put(settings)

    const result = await syncOnce({ db: a, drive: drive.client() })

    expect(result.uploaded.sort()).toEqual([
      'days-2026-11.json',
      'days-2026-12.json',
      'letters.json',
      'settings.json',
    ])
    expect(drive.read('days-2026-12.json')).toEqual({
      version: 1,
      records: [day('2026-12-01', 'dec', '2026-12-01T10:00:00+05:30')],
    })
    expect(drive.read('settings.json')).toEqual({ version: 1, records: [settings] })
    expect(drive.read('vision.json')).toBeUndefined() // nothing to store
    const ids = (await a.meta.get(META_DRIVE_FILE_IDS))?.value as Record<string, string>
    expect(Object.keys(ids).sort()).toEqual([
      'days-2026-11.json',
      'days-2026-12.json',
      'letters.json',
      'settings.json',
    ])
    expect((await a.meta.get(META_LAST_SYNC_AT))?.value).toBe(result.lastSyncAt)
  })

  it('converges two devices editing different and the same records', async () => {
    const drive = new FakeDrive()
    const a = device()
    const b = device()
    await a.days.put(day('2026-12-01', 'a first', '2026-12-01T10:00:00Z'))
    await syncOnce({ db: a, drive: drive.client() })
    await syncOnce({ db: b, drive: drive.client() })
    expect((await b.days.get('2026-12-01'))?.entry).toBe('a first')

    // Both edit the same day; B is later. A also adds a new day, B a letter.
    await a.days.put(day('2026-12-01', 'a edit', '2026-12-01T11:00:00Z'))
    await a.days.put(day('2026-12-02', 'a new', '2026-12-02T09:00:00Z'))
    await b.days.put(day('2026-12-01', 'b edit', '2026-12-01T12:00:00Z'))
    await b.letters.put(letter('l1', 'from b', '2026-12-01T12:00:00Z'))

    await syncOnce({ db: a, drive: drive.client() })
    await syncOnce({ db: b, drive: drive.client() })
    await syncOnce({ db: a, drive: drive.client() })

    for (const d of [a, b]) {
      expect((await d.days.get('2026-12-01'))?.entry).toBe('b edit')
      expect((await d.days.get('2026-12-02'))?.entry).toBe('a new')
      expect((await d.letters.get('l1'))?.body).toBe('from b')
    }
    // updatedAt is copied as-is, never restamped.
    expect((await a.days.get('2026-12-01'))?.updatedAt).toBe('2026-12-01T12:00:00Z')
  })

  it('propagates a delete as a tombstone', async () => {
    const drive = new FakeDrive()
    const a = device()
    const b = device()
    await a.days.put(day('2026-12-05', 'secret', '2026-12-05T10:00:00Z'))
    await syncOnce({ db: a, drive: drive.client() })
    await syncOnce({ db: b, drive: drive.client() })

    await b.days.put(day('2026-12-05', '', '2026-12-06T10:00:00Z', true))
    await syncOnce({ db: b, drive: drive.client() })
    await syncOnce({ db: a, drive: drive.client() })

    const onA = await a.days.get('2026-12-05')
    expect(onA?.deleted).toBe(true)
    const file = drive.read('days-2026-12.json') as { records: DayPage[] }
    expect(file.records).toHaveLength(1)
    expect(file.records[0].deleted).toBe(true)
  })

  it('does not re-upload or loop when nothing changed', async () => {
    const drive = new FakeDrive()
    const a = device()
    const b = device()
    await a.days.put(day('2026-12-01', 'x', '2026-12-01T10:00:00Z'))
    await a.letters.put(letter('l1', 'y', '2026-12-01T10:00:00Z'))
    await syncOnce({ db: a, drive: drive.client() })
    await syncOnce({ db: b, drive: drive.client() })
    const uploads = drive.uploads

    const ra = await syncOnce({ db: a, drive: drive.client() })
    const rb = await syncOnce({ db: b, drive: drive.client() })
    await syncOnce({ db: a, drive: drive.client() })
    expect(drive.uploads).toBe(uploads)
    expect(ra.uploaded).toEqual([])
    expect(rb.uploaded).toEqual([])
    expect(rb.pulled).toBe(0)

    // Unchanged groups are skipped without downloading.
    const downloads = drive.calls.download
    const again = await syncOnce({ db: a, drive: drive.client() })
    expect(drive.calls.download).toBe(downloads)
    expect(again.skipped.sort()).toEqual(
      ['days-2026-12.json', 'letters.json', 'settings.json', 'vision.json'].filter((f) => drive.read(f)),
    )
  })

  it('a tie in updatedAt does not ping-pong between devices', async () => {
    const drive = new FakeDrive()
    const a = device()
    const b = device()
    await a.days.put(day('2026-12-01', 'from a', '2026-12-01T10:00:00Z'))
    await b.days.put(day('2026-12-01', 'from b', '2026-12-01T10:00:00Z'))
    await syncOnce({ db: a, drive: drive.client() })
    await syncOnce({ db: b, drive: drive.client() })
    const uploads = drive.uploads
    await syncOnce({ db: a, drive: drive.client() })
    await syncOnce({ db: b, drive: drive.client() })
    expect(drive.uploads).toBe(uploads)
  })

  it('merges and removes duplicate files with the same name', async () => {
    const drive = new FakeDrive()
    drive.put('letters.json', { version: 1, records: [letter('l1', 'one', '2026-12-01T10:00:00Z')] })
    drive.put('letters.json', { version: 1, records: [letter('l2', 'two', '2026-12-01T10:00:00Z')] })
    const a = device()
    await syncOnce({ db: a, drive: drive.client() })
    expect((await a.letters.toArray()).map((l) => l.id).sort()).toEqual(['l1', 'l2'])
    const left = [...drive.files.values()].filter((f) => f.name === 'letters.json')
    expect(left).toHaveLength(1)
    expect((JSON.parse(left[0].content) as { records: Letter[] }).records).toHaveLength(2)
  })

  it('refuses files from a newer format version without touching them', async () => {
    const drive = new FakeDrive()
    drive.put('vision.json', { version: 2, records: [] })
    const a = device()
    await expect(syncOnce({ db: a, drive: drive.client() })).rejects.toThrow(/newer version/)
    expect(drive.uploads).toBe(0)
  })

  it('ignores malformed records in a remote file', async () => {
    const drive = new FakeDrive()
    drive.put('days-2026-12.json', {
      version: 1,
      records: [day('2026-12-01', 'ok', '2026-12-01T10:00:00Z'), { date: '2026-12-02' }, null, 'junk'],
    })
    const a = device()
    await syncOnce({ db: a, drive: drive.client() })
    expect(await a.days.toCollection().primaryKeys()).toEqual(['2026-12-01'])
  })

  it('never overwrites a local edit that is newer than the remote winner', async () => {
    const drive = new FakeDrive()
    drive.put('days-2026-12.json', {
      version: 1,
      records: [day('2026-12-01', 'remote', '2026-12-01T10:00:00Z')],
    })
    const a = device()
    await a.days.put(day('2026-12-01', 'local newer', '2026-12-01T12:00:00Z'))
    await syncOnce({ db: a, drive: drive.client() })
    expect((await a.days.get('2026-12-01'))?.entry).toBe('local newer')
    expect((drive.read('days-2026-12.json') as { records: DayPage[] }).records[0].entry).toBe('local newer')
  })
})

describe('coalesce', () => {
  it('never runs twice at once and runs once more after requests made while running', async () => {
    let running = 0
    let maxRunning = 0
    let runs = 0
    const release: Array<() => void> = []
    const run = coalesce(async () => {
      running++
      runs++
      maxRunning = Math.max(maxRunning, running)
      await new Promise<void>((r) => release.push(r))
      running--
    })
    const p1 = run()
    const p2 = run()
    const p3 = run()
    expect(p2).toBe(p3)
    release.shift()?.()
    await p1
    await new Promise((r) => setTimeout(r, 0))
    release.shift()?.()
    await p2
    expect(runs).toBe(2)
    expect(maxRunning).toBe(1)
  })
})
