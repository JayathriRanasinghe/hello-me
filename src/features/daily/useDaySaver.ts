import { useCallback, useEffect, useMemo, useRef } from 'react'
import { dayRepo, type DayPageInput, type ISODate } from '@/data'

export const SAVE_DELAY_MS = 600

type Patch = Partial<Omit<DayPageInput, 'date'>>

export interface DaySaver {
  /** Merge a change into the pending patch and save it after a short pause (or now). */
  queue: (patch: Patch, immediate?: boolean) => void
  /** Save whatever is pending right away. */
  flush: () => void
  /** True while a change is waiting or on its way to the database. */
  isBusy: () => boolean
}

/**
 * Debounced autosave for one day. Pending changes are flushed on blur (callers
 * call flush), when the tab is hidden, when the page is closed and on unmount
 * (route change). A failed save keeps its changes pending for the next flush.
 */
export function useDaySaver(date: ISODate): DaySaver {
  const pending = useRef<Patch>({})
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const inFlight = useRef(0)

  const flush = useCallback(() => {
    if (timer.current !== undefined) clearTimeout(timer.current)
    timer.current = undefined
    const patch = pending.current
    if (Object.keys(patch).length === 0) return
    pending.current = {}
    inFlight.current += 1
    Promise.resolve()
      .then(() => dayRepo.update(date, patch))
      .catch((err: unknown) => {
        console.error('Could not save the day page', err)
        // Keep the failed change, but let anything typed since win.
        pending.current = { ...patch, ...pending.current }
      })
      .finally(() => {
        inFlight.current -= 1
      })
  }, [date])

  const queue = useCallback(
    (patch: Patch, immediate = false) => {
      pending.current = { ...pending.current, ...patch }
      if (timer.current !== undefined) clearTimeout(timer.current)
      if (immediate) flush()
      else timer.current = setTimeout(flush, SAVE_DELAY_MS)
    },
    [flush],
  )

  const isBusy = useCallback(() => inFlight.current > 0 || Object.keys(pending.current).length > 0, [])

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  return useMemo(() => ({ queue, flush, isBusy }), [queue, flush, isBusy])
}
