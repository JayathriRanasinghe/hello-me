// Live views of the database for components. Built on dexie-react-hooks'
// useLiveQuery, so they re-render on any change to the tables they read —
// including writes the sync engine makes directly through `db`.
// `undefined` means "still loading".
import { useLiveQuery } from 'dexie-react-hooks'
import type { DayPage, ISODate, ISOMonth, Letter, Settings, VisionItem } from './models'
import { dayRepo, emptyDayPage, letterRepo, settingsRepo, visionRepo } from './repositories'

/*
 * useLiveQuery keeps returning the previous result while a query with new deps
 * is loading. For keyed hooks that would briefly hand out, say, yesterday's page
 * for today's date (and an autosave could then write it to the wrong day), so
 * each keyed result is tagged with its key and discarded when it is stale.
 */

/** The page for a date; an emptyDayPage(date) if nothing is stored yet. */
export function useDayPage(date: ISODate): DayPage | undefined {
  const page = useLiveQuery(async () => (await dayRepo.get(date)) ?? emptyDayPage(date), [date])
  return page?.date === date ? page : undefined
}

/**
 * Good things from days before `date`, newest first; only queried while `enabled`
 * (an empty list otherwise), so ordinary days don't pay for it.
 */
export function useGoodThingsBefore(
  date: ISODate,
  enabled: boolean,
): { date: ISODate; text: string }[] | undefined {
  const result = useLiveQuery(
    async () => ({ key: date + enabled, items: enabled ? await dayRepo.goodThingsBefore(date) : [] }),
    [date, enabled],
  )
  return result?.key === date + enabled ? result.items : undefined
}

/** Not-deleted pages of a month, ascending by date. */
export function useMonthDays(month: ISOMonth): DayPage[] | undefined {
  const result = useLiveQuery(async () => ({ month, days: await dayRepo.listMonth(month) }), [month])
  return result?.month === month ? result.days : undefined
}

/** Not-deleted vision items of a year, ascending by order. */
export function useVisionItems(year: number): VisionItem[] | undefined {
  const result = useLiveQuery(async () => ({ year, items: await visionRepo.list(year) }), [year])
  return result?.year === year ? result.items : undefined
}

/** Not-deleted letters, newest writtenOn first. */
export function useLetters(): Letter[] | undefined {
  return useLiveQuery(() => letterRepo.list(), [])
}

/** Stored settings, or the defaults when nothing is stored yet. */
export function useSettings(): Settings | undefined {
  return useLiveQuery(() => settingsRepo.get(), [])
}
