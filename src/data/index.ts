/**
 * Public API of the data layer. UI code imports from '@/data' only, never from
 * db.ts directly.
 */
export * from './models'
export { db } from './db'
export { dayRepo, visionRepo, letterRepo, settingsRepo, emptyDayPage, DEFAULT_SETTINGS } from './repositories'
export type { VisionItemDraft, LetterDraft, SettingsPatch } from './repositories'
export {
  useDayPage,
  useMonthDays,
  useVisionItems,
  useLetters,
  useSettings,
  useGoodThingsBefore,
} from './hooks'
export { onLocalChange } from './changes'
export { exportAll, exportMarkdown, isSealed } from './export'
export type { JournalExport, ExportOptions } from './export'
export { DataValidationError, VISION_CATEGORIES, MAX_TAGS, MAX_TAG_LENGTH } from './validate'
export {
  downloadBackup,
  downloadMarkdown,
  restoreBackup,
  eraseThisDevice,
  requestPersistentStorage,
  BackupError,
  MAX_BACKUP_BYTES,
} from './backup'
export type { RestoreResult } from './backup'
export { sanitizeRecord } from './records'
