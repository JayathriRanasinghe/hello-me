import type { ISODate, Mood } from '@/data'
import { dayNumber } from './prompts'

/** The lowest mood marks a hard day. Nothing reads or judges what was written. */
export function isHardDay(mood: Mood | null): boolean {
  return mood === 1
}

/** Gentle prompts for a hard day: no cheering up, just room. */
export const HARD_DAY_PROMPTS: readonly string[] = [
  'What made today hard?',
  'What would you say to a friend who had this day?',
  'What is one thing you need right now?',
  'What is one small thing that could make tonight a little easier?',
  'What got you through today, even a little?',
]

export function hardPromptFor(date: ISODate): string {
  const n = HARD_DAY_PROMPTS.length
  return HARD_DAY_PROMPTS[((dayNumber(date) % n) + n) % n]
}

/** One of their own earlier good things, the same one all day (so it doesn't flicker), or null. */
export function goodThingFor<T>(items: readonly T[] | undefined, date: ISODate): T | null {
  if (!items || items.length === 0) return null
  return items[(((dayNumber(date) * 7) % items.length) + items.length) % items.length]
}
