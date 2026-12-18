export { dayOfYear } from '@/lib/pageNumbers'
import { dayPages } from '@/lib/pageNumbers'
import type { ISODate } from '@/data'

/** Printed page numbers of a day's spread (see src/lib/pageNumbers.ts). */
export function dayPageNumbers(date: ISODate): { left: number; right: number } {
  return dayPages(date)
}
