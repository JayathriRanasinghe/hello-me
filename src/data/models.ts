/**
 * Shared data model. This file is the contract between the UI, the local
 * database and the sync engine: change it only with care, and bump the Dexie
 * schema version in db.ts when a stored shape changes.
 */

/** A calendar date in Sri Lanka time, 'YYYY-MM-DD'. */
export type ISODate = string
/** A calendar month, 'YYYY-MM'. */
export type ISOMonth = string
/** An instant, ISO 8601 with offset, e.g. '2026-12-18T14:32:00+05:30'. */
export type ISOTimestamp = string

/** Every record that syncs carries these: newest updatedAt wins, deletes are tombstones. */
export interface Syncable {
  updatedAt: ISOTimestamp
  deleted: boolean
}

export type Mood = 1 | 2 | 3 | 4 | 5

/** One day = one spread: diary on the left page, gratitude on the right. */
export interface DayPage extends Syncable {
  date: ISODate
  // left page: diary
  entry: string
  mood: Mood | null
  weather: string
  place: string
  // right page: gratitude
  grateful: [string, string, string]
  thankYou: string
  prompt: string
  answer: string
  tags: string[]
}

export type VisionCategory = 'travel' | 'health' | 'learning' | 'home' | 'mind' | 'family' | 'work' | 'other'

export interface VisionItem extends Syncable {
  id: string
  year: number
  category: VisionCategory
  text: string
  photoId: string | null
  order: number
  /** Achieved. Optional so items saved before this existed (and their Drive copies) still load as "not done". */
  done?: boolean
}

export interface Letter extends Syncable {
  id: string
  kind: 'past' | 'future'
  /** e.g. "To me, in 2021" */
  title: string
  body: string
  writtenOn: ISODate
  /** Future letters stay sealed until this date. Null for past letters. */
  opensOn: ISODate | null
}

export interface Photo extends Syncable {
  id: string
  mime: string
  blob: Blob
}

export interface Settings extends Syncable {
  id: 'me'
  ownerName: string
  poyaReminders: boolean
}

/** Local-only bookkeeping (never synced): last sync time, Drive file ids, etc. */
export interface MetaRow {
  key: string
  value: unknown
}

/** Fields the caller supplies when saving; updatedAt/deleted are set by the repository. */
export type DayPageInput = Omit<DayPage, 'updatedAt' | 'deleted'>
export type VisionItemInput = Omit<VisionItem, 'updatedAt' | 'deleted'>
export type LetterInput = Omit<Letter, 'updatedAt' | 'deleted'>
