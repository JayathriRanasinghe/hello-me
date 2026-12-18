import type { GoodThing } from './buildMonthly'

/** Pastel note fills and small tilts, cycled so neighbouring notes differ. */
export const NOTE_STYLES = [
  { bg: 'bg-tab-vision', tilt: '-rotate-[1.5deg]' },
  { bg: 'bg-tab-gratitude', tilt: 'rotate-[1.5deg]' },
  { bg: 'bg-tab-diary', tilt: 'rotate-1' },
  { bg: 'bg-tab-calendar', tilt: '-rotate-1' },
  { bg: 'bg-tab-letters', tilt: '-rotate-2' },
  { bg: 'bg-sticky', tilt: 'rotate-[1.5deg]' },
] as const

export function noteStyle(i: number) {
  return NOTE_STYLES[((i % NOTE_STYLES.length) + NOTE_STYLES.length) % NOTE_STYLES.length]
}

export const MAX_NOTES = 6

/** Most recent first, the picked memory (if any) at the front, at most six. */
export function notesToShow(goodThings: GoodThing[], picked: GoodThing | null, max = MAX_NOTES): GoodThing[] {
  const recent = [...goodThings].reverse()
  const rest = picked ? recent.filter((g) => g !== picked) : recent
  return (picked ? [picked, ...rest] : rest).slice(0, max)
}
