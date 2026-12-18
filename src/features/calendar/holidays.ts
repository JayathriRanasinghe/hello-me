import type { ISODate, ISOMonth } from '@/data/models'
import { isValidDate } from '@/lib/dates'

export type DayKind = 'poya' | 'holiday'

export interface SpecialDay {
  date: ISODate
  name: string
  kind: DayKind
  note: string
}

export interface HolidayFile {
  source: string
  days: SpecialDay[]
}

/**
 * Checks one data/<year>.json file and returns its days sorted by date.
 * Throws on a malformed file so a bad contribution fails the tests.
 */
export function parseHolidayFile(year: number, raw: unknown): HolidayFile {
  const file = raw as Partial<HolidayFile> | null
  if (!file || typeof file.source !== 'string' || !/^https:\/\//.test(file.source)) {
    throw new Error(`data/${year}.json: "source" must be an https URL`)
  }
  if (!Array.isArray(file.days)) throw new Error(`data/${year}.json: "days" must be an array`)
  const days = file.days.map((d, i) => {
    const at = `data/${year}.json days[${i}]`
    if (typeof d?.date !== 'string' || !isValidDate(d.date) || !d.date.startsWith(`${year}-`)) {
      throw new Error(`${at}: date must be a valid ${year}-MM-DD`)
    }
    if (d.kind !== 'poya' && d.kind !== 'holiday') throw new Error(`${at}: kind must be "poya" or "holiday"`)
    if (typeof d.name !== 'string' || !d.name.trim()) throw new Error(`${at}: name is required`)
    return { date: d.date, name: d.name, kind: d.kind, note: typeof d.note === 'string' ? d.note : '' }
  })
  days.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === 'poya' ? -1 : 1))
  return { source: file.source, days }
}

const modules = import.meta.glob<unknown>('./data/*.json', { eager: true, import: 'default' })

/** Every year that has a data file, parsed. */
export const HOLIDAYS: ReadonlyMap<number, HolidayFile> = new Map(
  Object.entries(modules)
    .map(([path, raw]) => {
      const year = Number(/(\d{4})\.json$/.exec(path)?.[1])
      return [year, parseHolidayFile(year, raw)] as const
    })
    .sort((a, b) => a[0] - b[0]),
)

export function availableYears(data: ReadonlyMap<number, HolidayFile> = HOLIDAYS): number[] {
  return [...data.keys()]
}

/** Null when nobody has added that year's dates yet. */
export function daysOfYear(
  year: number,
  data: ReadonlyMap<number, HolidayFile> = HOLIDAYS,
): SpecialDay[] | null {
  return data.get(year)?.days ?? null
}

/** The month's Poya days and holidays; null if its year has no data. */
export function daysOfMonth(
  month: ISOMonth,
  data: ReadonlyMap<number, HolidayFile> = HOLIDAYS,
): SpecialDay[] | null {
  const days = daysOfYear(Number(month.slice(0, 4)), data)
  return days ? days.filter((d) => d.date.startsWith(month)) : null
}

/** The next `count` special days strictly after `after`, across all known years. */
export function upcomingAfter(
  after: ISODate,
  count: number,
  data: ReadonlyMap<number, HolidayFile> = HOLIDAYS,
): SpecialDay[] {
  const all = [...data.values()].flatMap((f) => f.days)
  return all.filter((d) => d.date > after).slice(0, count)
}

/** Poya days on or after `from`, across all known years. */
export function poyaDaysFrom(from: ISODate, data: ReadonlyMap<number, HolidayFile> = HOLIDAYS): SpecialDay[] {
  return [...data.values()].flatMap((f) => f.days).filter((d) => d.kind === 'poya' && d.date >= from)
}
