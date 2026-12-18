import { isValidDate } from '@/lib/dates'
import type { ISODate, Mood, VisionCategory } from './models'

/** Thrown when a repository receives input that cannot be stored. */
export class DataValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DataValidationError'
  }
}

export const MAX_TAGS = 12
export const MAX_TAG_LENGTH = 32

export const VISION_CATEGORIES: readonly VisionCategory[] = [
  'travel',
  'health',
  'learning',
  'home',
  'mind',
  'family',
  'work',
  'other',
]

function fail(message: string): never {
  throw new DataValidationError(message)
}

export function checkDate(value: unknown, field = 'date'): ISODate {
  if (typeof value !== 'string' || !isValidDate(value))
    fail(`${field} must be a valid YYYY-MM-DD date, got ${String(value)}`)
  return value
}

/** Free text is stored exactly as typed (no trimming): users type spaces while writing. */
export function checkText(value: unknown, field: string): string {
  if (typeof value !== 'string') fail(`${field} must be a string`)
  return value
}

export function checkMood(value: unknown): Mood | null {
  if (value === null) return null
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5) return value as Mood
  return fail(`mood must be 1–5 or null, got ${String(value)}`)
}

export function checkGrateful(value: unknown): [string, string, string] {
  if (!Array.isArray(value) || value.length !== 3) fail('grateful must have exactly 3 entries')
  return [
    checkText(value[0], 'grateful[0]'),
    checkText(value[1], 'grateful[1]'),
    checkText(value[2], 'grateful[2]'),
  ]
}

/** Trim, lower-case, cap each at 32 chars, drop empties and duplicates, keep the first 12. */
export function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) fail('tags must be an array of strings')
  const out: string[] = []
  for (const raw of value) {
    const tag = checkText(raw, 'tag').trim().toLowerCase().slice(0, MAX_TAG_LENGTH).trim()
    if (tag && !out.includes(tag)) out.push(tag)
    if (out.length === MAX_TAGS) break
  }
  return out
}

export function checkYear(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1000 || value > 9999)
    fail(`year must be a 4-digit integer, got ${String(value)}`)
  return value
}

export function checkCategory(value: unknown): VisionCategory {
  if (!VISION_CATEGORIES.includes(value as VisionCategory)) fail(`unknown vision category ${String(value)}`)
  return value as VisionCategory
}

export function checkId(value: unknown, field = 'id'): string {
  if (typeof value !== 'string' || value.length === 0) fail(`${field} must be a non-empty string`)
  return value
}

export function checkOrder(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail('order must be a finite number')
  return value
}

export function checkBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') fail(`${field} must be a boolean`)
  return value
}
