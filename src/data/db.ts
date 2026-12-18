import Dexie, { type EntityTable } from 'dexie'
import type { DayPage, Letter, MetaRow, Photo, Settings, VisionItem } from './models'

/**
 * The on-device database (IndexedDB). It is the source of truth on each
 * device; the sync engine copies changes to and from Google Drive.
 */
export class HelloMeDB extends Dexie {
  days!: EntityTable<DayPage, 'date'>
  vision!: EntityTable<VisionItem, 'id'>
  letters!: EntityTable<Letter, 'id'>
  photos!: EntityTable<Photo, 'id'>
  settings!: EntityTable<Settings, 'id'>
  meta!: EntityTable<MetaRow, 'key'>

  constructor(name = 'hello-me') {
    super(name)
    this.version(1).stores({
      days: 'date, updatedAt',
      vision: 'id, year, updatedAt',
      letters: 'id, kind, updatedAt',
      photos: 'id, updatedAt',
      settings: 'id',
      meta: 'key',
    })
  }
}

export const db = new HelloMeDB()
