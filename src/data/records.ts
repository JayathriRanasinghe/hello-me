/**
 * Checks for records that come from outside this device's repositories: Google Drive files and backup
 * files. Each record is checked with the same rules as a local save, so a corrupted or hand-edited file
 * can't put something into the database that the pages can't show.
 *
 * Fields this version doesn't know are kept as they are, so a record written by a newer version of the
 * app survives a round trip through an older one.
 */
import type { DayPage, Letter, Settings, Syncable, VisionItem } from './models'
import {
  checkBoolean,
  checkCategory,
  checkDate,
  checkGrateful,
  checkId,
  checkMood,
  checkOrder,
  checkText,
  checkYear,
  DataValidationError,
  normalizeTags,
} from './validate'

export type RecordKind = 'day' | 'vision' | 'letter' | 'settings'

/** Far more than anyone types into one field; stops a broken file from filling the device. */
export const MAX_FIELD_LENGTH = 200_000
/** A timestamp further ahead than this comes from a clock that is wrong. */
export const FUTURE_SLACK_MS = 10 * 60 * 1000

function fail(message: string): never {
  throw new DataValidationError(message)
}

function text(value: unknown, field: string): string {
  const s = checkText(value, field)
  if (s.length > MAX_FIELD_LENGTH) fail(`${field} is too long`)
  return s
}

/**
 * updatedAt and deleted. A timestamp in the future (a device whose clock is wrong) is pulled back to
 * now, so that record can't win every later conflict.
 */
function syncFields(raw: Record<string, unknown>, nowMs: number): Syncable {
  const { updatedAt, deleted } = raw
  if (typeof updatedAt !== 'string') fail('updatedAt must be a string')
  const ms = Date.parse(updatedAt)
  if (Number.isNaN(ms)) fail('updatedAt must be a timestamp')
  return {
    updatedAt: ms > nowMs + FUTURE_SLACK_MS ? new Date(nowMs).toISOString() : updatedAt,
    deleted: checkBoolean(deleted, 'deleted'),
  }
}

function day(r: Record<string, unknown>): Omit<DayPage, keyof Syncable> {
  return {
    date: checkDate(r.date),
    entry: text(r.entry, 'entry'),
    mood: checkMood(r.mood ?? null),
    weather: text(r.weather, 'weather'),
    place: text(r.place, 'place'),
    grateful: checkGrateful(r.grateful).map((g, i) => text(g, `grateful[${i}]`)) as [string, string, string],
    thankYou: text(r.thankYou, 'thankYou'),
    prompt: text(r.prompt, 'prompt'),
    answer: text(r.answer, 'answer'),
    tags: normalizeTags(r.tags),
  }
}

function vision(r: Record<string, unknown>): Omit<VisionItem, keyof Syncable> {
  return {
    id: checkId(r.id),
    year: checkYear(r.year),
    category: checkCategory(r.category),
    text: text(r.text, 'text'),
    photoId: r.photoId === null || r.photoId === undefined ? null : checkId(r.photoId, 'photoId'),
    order: checkOrder(r.order),
    done: r.done === undefined ? false : checkBoolean(r.done, 'done'),
  }
}

function letter(r: Record<string, unknown>): Omit<Letter, keyof Syncable> {
  if (r.kind !== 'past' && r.kind !== 'future') fail('letter kind must be past or future')
  return {
    id: checkId(r.id),
    kind: r.kind,
    title: text(r.title, 'title'),
    body: text(r.body, 'body'),
    writtenOn: checkDate(r.writtenOn, 'writtenOn'),
    opensOn: r.kind === 'future' ? checkDate(r.opensOn, 'opensOn') : null,
  }
}

function settings(r: Record<string, unknown>): Omit<Settings, keyof Syncable> {
  if (r.id !== 'me') fail('settings id must be "me"')
  return {
    id: 'me',
    ownerName: text(r.ownerName ?? '', 'ownerName'),
    poyaReminders: r.poyaReminders === undefined ? true : checkBoolean(r.poyaReminders, 'poyaReminders'),
  }
}

const CHECKS = { day, vision, letter, settings } as const

/** The record, checked and tidied, or null if it can't be stored. */
export function sanitizeRecord(kind: RecordKind, raw: unknown, nowMs: number = Date.now()): Syncable | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  try {
    return { ...r, ...CHECKS[kind](r), ...syncFields(r, nowMs) } as Syncable
  } catch (err) {
    if (err instanceof DataValidationError) return null
    throw err
  }
}
