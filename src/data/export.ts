import { longDate, nowStamp, today, weekdayName } from '@/lib/dates'
import { db } from './db'
import type { DayPage, ISODate, ISOTimestamp, Letter, Settings, VisionCategory, VisionItem } from './models'
import { settingsRepo } from './repositories'

export interface JournalExport {
  version: 1
  exportedAt: ISOTimestamp
  days: DayPage[]
  vision: VisionItem[]
  letters: Letter[]
  settings: Settings
}

export interface ExportOptions {
  /** "Today" for deciding which future letters are still sealed. Defaults to today in Sri Lanka. */
  today?: ISODate
}

/** Everything not deleted (photos excluded), as plain JSON-ready data. Sealed letters are included in full. */
export async function exportAll(): Promise<JournalExport> {
  const [days, vision, letters, settings] = await Promise.all([
    db.days.filter((d) => !d.deleted).toArray(),
    db.vision.filter((v) => !v.deleted).toArray(),
    db.letters.filter((l) => !l.deleted).toArray(),
    settingsRepo.get(),
  ])
  days.sort((a, b) => a.date.localeCompare(b.date))
  vision.sort((a, b) => a.year - b.year || a.order - b.order)
  letters.sort((a, b) => a.writtenOn.localeCompare(b.writtenOn))
  return { version: 1, exportedAt: nowStamp(), days, vision, letters, settings }
}

/** True while a future letter's open date has not arrived. */
export function isSealed(letter: Letter, on: ISODate = today()): boolean {
  return letter.kind === 'future' && letter.opensOn !== null && letter.opensOn > on
}

const MOOD_WORDS = ['', 'low', 'meh', 'okay', 'good', 'great'] as const

const CATEGORY_LABELS: Record<VisionCategory, string> = {
  travel: 'Travel',
  health: 'Health',
  learning: 'Learning',
  home: 'Home',
  mind: 'Mind',
  family: 'Family',
  work: 'Work',
  other: 'Other',
}

const blank = (s: string) => s.trim() === ''

function hasContent(d: DayPage): boolean {
  return (
    !blank(d.entry) ||
    d.mood !== null ||
    !blank(d.weather) ||
    !blank(d.place) ||
    d.grateful.some((g) => !blank(g)) ||
    !blank(d.thankYou) ||
    !blank(d.answer) ||
    d.tags.length > 0
  )
}

function dayMarkdown(d: DayPage): string {
  const out: string[] = [`### ${weekdayName(d.date)}, ${longDate(d.date)}`, '']
  const facts = [
    d.mood !== null ? `Mood: ${d.mood}/5 (${MOOD_WORDS[d.mood]})` : '',
    blank(d.weather) ? '' : `Weather: ${d.weather.trim()}`,
    blank(d.place) ? '' : `Place: ${d.place.trim()}`,
  ].filter(Boolean)
  if (facts.length) out.push(`_${facts.join(' · ')}_`, '')
  if (!blank(d.entry)) out.push(d.entry.trim(), '')
  const grateful = d.grateful.filter((g) => !blank(g))
  if (grateful.length)
    out.push('**Grateful for**', '', ...grateful.map((g, i) => `${i + 1}. ${g.trim()}`), '')
  if (!blank(d.thankYou)) out.push(`**Someone to thank:** ${d.thankYou.trim()}`, '')
  if (!blank(d.answer)) {
    if (!blank(d.prompt)) out.push(`**${d.prompt.trim()}**`, '')
    out.push(d.answer.trim(), '')
  }
  if (d.tags.length) out.push(`Tags: ${d.tags.map((t) => `#${t}`).join(' ')}`, '')
  return out.join('\n')
}

function letterMarkdown(l: Letter, on: ISODate): string {
  const title = blank(l.title)
    ? l.kind === 'future'
      ? 'A letter to future me'
      : 'A letter to past me'
    : l.title.trim()
  const out = [`### ${title}`, '', `_Written ${longDate(l.writtenOn)}_`, '']
  if (isSealed(l, on)) out.push(`Sealed until ${longDate(l.opensOn!)}.`, '')
  else {
    if (l.kind === 'future' && l.opensOn) out.push(`_Opened ${longDate(l.opensOn)}_`, '')
    if (!blank(l.body)) out.push(l.body.trim(), '')
  }
  return out.join('\n')
}

/**
 * A readable Markdown copy of the journal: every written day (oldest first),
 * then the vision board by year, then letters. Future letters that are still
 * sealed show only their open date.
 */
export async function exportMarkdown(options: ExportOptions = {}): Promise<string> {
  const on = options.today ?? today()
  const data = await exportAll()
  const who = data.settings.ownerName.trim()
  const out: string[] = [`# Hello, Me${who ? ` — ${who}` : ''}`, '', `_Exported ${longDate(on)}_`, '']

  const days = data.days.filter(hasContent)
  if (days.length) out.push('## Diary', '', ...days.map(dayMarkdown))

  if (data.vision.length) {
    out.push('## Vision board', '')
    const years = [...new Set(data.vision.map((v) => v.year))]
    for (const year of years) {
      out.push(`### ${year}`, '')
      for (const v of data.vision.filter((x) => x.year === year))
        out.push(`- ${v.done ? '[x]' : '[ ]'} **${CATEGORY_LABELS[v.category]}:** ${v.text.trim()}`)
      out.push('')
    }
  }

  if (data.letters.length) out.push('## Letters', '', ...data.letters.map((l) => letterMarkdown(l, on)))

  return `${out.join('\n').trimEnd()}\n`
}
