import { nowStamp } from '@/lib/dates'
import { isValidMonth } from '@/lib/dates'
import { newId } from '@/lib/ids'
import { emitLocalChange } from './changes'
import { db } from './db'
import type {
  DayPage,
  DayPageInput,
  ISODate,
  ISOMonth,
  Letter,
  LetterInput,
  Settings,
  VisionItem,
  VisionItemInput,
} from './models'
import {
  DataValidationError,
  checkBoolean,
  checkCategory,
  checkDate,
  checkGrateful,
  checkId,
  checkMood,
  checkOrder,
  checkText,
  checkYear,
  normalizeTags,
} from './validate'

/** A vision item to save: omit `id` to create one, omit `order` to put it last in its year. */
export type VisionItemDraft = Omit<VisionItemInput, 'id' | 'order'> & { id?: string; order?: number }
/** A letter to save: omit `id` to create one. */
export type LetterDraft = Omit<LetterInput, 'id'> & { id?: string }
export type SettingsPatch = Partial<Omit<Settings, 'id' | 'updatedAt' | 'deleted'>>

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  id: 'me',
  ownerName: '',
  poyaReminders: true,
  updatedAt: '',
  deleted: false,
})

/** A blank page for a date that has nothing written yet (not stored). */
export function emptyDayPage(date: ISODate): DayPage {
  return {
    date,
    entry: '',
    mood: null,
    weather: '',
    place: '',
    grateful: ['', '', ''],
    thankYou: '',
    prompt: '',
    answer: '',
    tags: [],
    updatedAt: '',
    deleted: false,
  }
}

// ---------------------------------------------------------------- helpers

function live<T extends { deleted: boolean }>(record: T | undefined): T | undefined {
  return record && !record.deleted ? record : undefined
}

/** Drops keys whose value is undefined, so `{ entry: undefined }` in a patch means "leave alone". */
function defined<T extends object>(patch: T): Partial<T> {
  return Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as Partial<T>
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => x === b[i])
  return a === b
}

/** True when every content field of `next` equals the stored record (sync metadata ignored). */
function unchanged<T extends object>(stored: T, next: T): boolean {
  return (Object.keys(next) as (keyof T)[]).every((k) => sameValue(stored[k], next[k]))
}

function stamp<T extends object>(input: T): T & { updatedAt: string; deleted: false } {
  return { ...input, updatedAt: nowStamp(), deleted: false }
}

function normalizeDay(input: DayPageInput): DayPageInput {
  return {
    date: checkDate(input.date),
    entry: checkText(input.entry, 'entry'),
    mood: checkMood(input.mood),
    weather: checkText(input.weather, 'weather'),
    place: checkText(input.place, 'place'),
    grateful: checkGrateful(input.grateful),
    thankYou: checkText(input.thankYou, 'thankYou'),
    prompt: checkText(input.prompt, 'prompt'),
    answer: checkText(input.answer, 'answer'),
    tags: normalizeTags(input.tags),
  }
}

function contentOf(page: DayPage): DayPageInput {
  const { updatedAt: _u, deleted: _d, ...rest } = page
  return rest
}

/** Runs a write, then tells the sync engine (only if something was actually written). */
async function write<T>(fn: () => Promise<{ result: T; wrote: boolean }>): Promise<T> {
  const { result, wrote } = await fn()
  if (wrote) emitLocalChange()
  return result
}

// ---------------------------------------------------------------- days

export const dayRepo = {
  get: async (date: ISODate): Promise<DayPage | undefined> => live(await db.days.get(checkDate(date))),

  /** Upsert; sets updatedAt to now and deleted=false. */
  save: async (page: DayPageInput): Promise<DayPage> => {
    const record = stamp(normalizeDay(page))
    await db.days.put(record)
    emitLocalChange()
    return record
  },

  /**
   * Patch a few fields of a day (creating it if missing). If the patch changes
   * nothing, nothing is written and the current page is returned as is.
   */
  update: async (date: ISODate, patch: Partial<DayPageInput>): Promise<DayPage> => {
    checkDate(date)
    return write(() =>
      db.transaction('rw', db.days, async () => {
        const current = live(await db.days.get(date)) ?? emptyDayPage(date)
        const next = normalizeDay({ ...contentOf(current), ...defined(patch), date })
        if (unchanged(contentOf(current), next)) return { result: current, wrote: false }
        const record = stamp(next)
        await db.days.put(record)
        return { result: record, wrote: true }
      }),
    )
  },

  /**
   * Good things written on days before `date`, newest first (at most `limit`), as { date, text }.
   * Used to show someone one of their own good days when today is hard.
   */
  goodThingsBefore: async (date: ISODate, limit = 200): Promise<{ date: ISODate; text: string }[]> => {
    const days = await db.days.where('date').below(checkDate(date)).reverse().toArray()
    const out: { date: ISODate; text: string }[] = []
    for (const d of days) {
      if (d.deleted) continue
      for (const g of d.grateful) {
        const text = g.trim()
        if (text) out.push({ date: d.date, text })
        if (out.length >= limit) return out
      }
    }
    return out
  },

  /** Not-deleted pages of a month, sorted by date ascending. */
  listMonth: async (month: ISOMonth): Promise<DayPage[]> => {
    if (!isValidMonth(month)) throw new DataValidationError(`month must be YYYY-MM, got ${String(month)}`)
    // Primary key order is date order.
    return db.days
      .where('date')
      .startsWith(`${month}-`)
      .filter((p) => !p.deleted)
      .toArray()
  },

  /** Tombstone (deleted=true, updatedAt=now). */
  remove: async (date: ISODate): Promise<void> => {
    checkDate(date)
    return write(() =>
      db.transaction('rw', db.days, async () => {
        const current = live(await db.days.get(date))
        if (!current) return { result: undefined, wrote: false }
        await db.days.put({ ...current, updatedAt: nowStamp(), deleted: true })
        return { result: undefined, wrote: true }
      }),
    )
  },
}

// ---------------------------------------------------------------- vision board

export const visionRepo = {
  /** Not-deleted items for a year, sorted by order. */
  list: async (year: number): Promise<VisionItem[]> => {
    const items = await db.vision.where('year').equals(checkYear(year)).toArray()
    return items.filter((v) => !v.deleted).sort((a, b) => a.order - b.order)
  },

  /** Create (no id) or replace (id) an item. Without an explicit order a new item goes last in its year. */
  save: async (item: VisionItemDraft): Promise<VisionItem> =>
    write(() =>
      db.transaction('rw', db.vision, async () => {
        const id = item.id === undefined ? newId() : checkId(item.id)
        const current = item.id === undefined ? undefined : live(await db.vision.get(id))
        const year = checkYear(item.year)
        let order: number
        if (item.order !== undefined) order = checkOrder(item.order)
        else if (current && current.year === year) order = current.order
        else {
          const siblings = await db.vision.where('year').equals(year).toArray()
          order = siblings.filter((v) => !v.deleted).reduce((max, v) => Math.max(max, v.order + 1), 0)
        }
        const photoId = item.photoId ?? null
        const next: VisionItemInput = {
          id,
          year,
          category: checkCategory(item.category),
          text: checkText(item.text, 'text'),
          photoId: photoId === null ? null : checkId(photoId, 'photoId'),
          order,
          done: checkBoolean(item.done ?? current?.done ?? false, 'done'),
        }
        if (current && unchanged(current, next)) return { result: current, wrote: false }
        const record = stamp(next)
        await db.vision.put(record)
        return { result: record, wrote: true }
      }),
    ),

  remove: async (id: string): Promise<void> =>
    write(() =>
      db.transaction('rw', db.vision, async () => {
        const current = live(await db.vision.get(checkId(id)))
        if (!current) return { result: undefined, wrote: false }
        await db.vision.put({ ...current, updatedAt: nowStamp(), deleted: true })
        return { result: undefined, wrote: true }
      }),
    ),
}

// ---------------------------------------------------------------- letters

export const letterRepo = {
  /** Not-deleted letters, newest writtenOn first. */
  list: async (): Promise<Letter[]> => {
    const letters = await db.letters.filter((l) => !l.deleted).toArray()
    return letters.sort(
      (a, b) => b.writtenOn.localeCompare(a.writtenOn) || b.updatedAt.localeCompare(a.updatedAt),
    )
  },

  /** Create (no id) or replace (id). Future letters need an opensOn date; past letters always get opensOn=null. */
  save: async (letter: LetterDraft): Promise<Letter> =>
    write(() =>
      db.transaction('rw', db.letters, async () => {
        const id = letter.id === undefined ? newId() : checkId(letter.id)
        const current = letter.id === undefined ? undefined : live(await db.letters.get(id))
        if (letter.kind !== 'past' && letter.kind !== 'future')
          throw new DataValidationError(`letter kind must be 'past' or 'future'`)
        const next: LetterInput = {
          id,
          kind: letter.kind,
          title: checkText(letter.title, 'title'),
          body: checkText(letter.body, 'body'),
          writtenOn: checkDate(letter.writtenOn, 'writtenOn'),
          opensOn: letter.kind === 'future' ? checkDate(letter.opensOn, 'opensOn') : null,
        }
        if (current && unchanged(current, next)) return { result: current, wrote: false }
        const record = stamp(next)
        await db.letters.put(record)
        return { result: record, wrote: true }
      }),
    ),

  remove: async (id: string): Promise<void> =>
    write(() =>
      db.transaction('rw', db.letters, async () => {
        const current = live(await db.letters.get(checkId(id)))
        if (!current) return { result: undefined, wrote: false }
        await db.letters.put({ ...current, updatedAt: nowStamp(), deleted: true })
        return { result: undefined, wrote: true }
      }),
    ),
}

// ---------------------------------------------------------------- settings

export const settingsRepo = {
  /** Stored settings, or the defaults (not written) when nothing is stored. */
  get: async (): Promise<Settings> => live(await db.settings.get('me')) ?? { ...DEFAULT_SETTINGS },

  /** Merge a patch; skips the write if it changes nothing. */
  update: async (patch: SettingsPatch): Promise<Settings> =>
    write(() =>
      db.transaction('rw', db.settings, async () => {
        const current = live(await db.settings.get('me')) ?? { ...DEFAULT_SETTINGS }
        const merged = { ...current, ...defined(patch) }
        const next = {
          id: 'me' as const,
          ownerName: checkText(merged.ownerName, 'ownerName'),
          poyaReminders: checkBoolean(merged.poyaReminders, 'poyaReminders'),
        }
        if (unchanged(current, next)) return { result: current, wrote: false }
        const record: Settings = stamp(next)
        await db.settings.put(record)
        return { result: record, wrote: true }
      }),
    ),
}
