import type { VisionCategory, VisionItem } from '@/data/models'

/** A board sheet shows six dreams, three on each page; more dreams go on further sheets. */
export const PER_PAGE = 3
export const PER_SHEET = PER_PAGE * 2
export const MAX_DREAM_LENGTH = 80

export const CATEGORIES: readonly VisionCategory[] = [
  'travel',
  'health',
  'learning',
  'home',
  'mind',
  'family',
  'work',
  'other',
]

export const CATEGORY_LABEL: Record<VisionCategory, string> = {
  travel: 'Travel',
  health: 'Health',
  learning: 'Learning',
  home: 'Home',
  mind: 'Mind',
  family: 'Family',
  work: 'Work',
  other: 'Other',
}

/** Pastel tile + dark label colour (label ≥ 4.5:1 on its tile). */
export const CATEGORY_STYLE: Record<VisionCategory, { bg: string; label: string }> = {
  travel: { bg: '#F6DDB0', label: '#6B4A12' },
  health: { bg: '#CFE0EA', label: '#2D5570' },
  learning: { bg: '#DCD3EE', label: '#4E4275' },
  home: { bg: '#CDE6D8', label: '#245C43' },
  mind: { bg: '#F2CED6', label: '#8E3046' },
  family: { bg: '#F6E7A8', label: '#6B4A12' },
  work: { bg: '#E4D8BC', label: '#5A4632' },
  other: { bg: '#F1E6C8', label: '#5A4632' },
}

const TILTS = [-2, 1.5, -1, -1.5, 2, 1]
const TAPE = [
  { left: '45%', rotate: 4 },
  { left: '35%', rotate: -5 },
  { left: '30%', rotate: 3 },
  { left: '30%', rotate: -3 },
  { left: '38%', rotate: 5 },
  { left: '44%', rotate: -4 },
]

/** The slight, hand-pinned rotation of the tile at a board position. */
export function tileLook(index: number): { tilt: number; tapeLeft: string; tapeRotate: number } {
  const i = ((index % TILTS.length) + TILTS.length) % TILTS.length
  return { tilt: TILTS[i], tapeLeft: TAPE[i].left, tapeRotate: TAPE[i].rotate }
}

/** '2027' → 2027; anything that isn't a 4-digit year in 2000–2100 → null. */
export function parseYear(param: string | undefined): number | null {
  if (!param || !/^\d{4}$/.test(param)) return null
  const y = Number(param)
  return y >= 2000 && y <= 2100 ? y : null
}

/** How many six-dream sheets a board needs (always at least one). */
export function sheetCount(count: number): number {
  return Math.max(1, Math.ceil(count / PER_SHEET))
}

/** One sheet of the board: its first three dreams on the left page, the next three on the right. */
export function splitBoard(
  items: readonly VisionItem[],
  sheet = 0,
): { left: VisionItem[]; right: VisionItem[] } {
  const sorted = [...items].sort((a, b) => a.order - b.order)
  const page = sorted.slice(sheet * PER_SHEET, (sheet + 1) * PER_SHEET)
  return { left: page.slice(0, PER_PAGE), right: page.slice(PER_PAGE) }
}

/** `order` for a newly pinned dream: after every existing one. */
export function nextOrder(items: readonly VisionItem[]): number {
  return items.reduce((max, it) => Math.max(max, it.order + 1), 0)
}

/** Caveat size that keeps a dream inside its tile. */
export function dreamFontSize(text: string, wide: boolean): number {
  const n = text.length
  if (wide) return n <= 40 ? 36 : n <= 60 ? 30 : 26
  return n <= 30 ? 30 : n <= 50 ? 26 : 22
}
