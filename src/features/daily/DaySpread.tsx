import { Page, Spread } from '@/book'
import { emptyDayPage, useDayPage, type ISODate } from '@/data'
import { longDate, weekdayName } from '@/lib/dates'
import { DiaryPage } from './DiaryPage'
import { GratitudePage } from './GratitudePage'
import { dayPageNumbers } from './pageNumbers'
import { useDaySaver } from './useDaySaver'

/** One day = one spread. Mount with key={date} so drafts and pending saves belong to one day. */
export function DaySpread({ date }: { date: ISODate }) {
  const stored = useDayPage(date)
  const saver = useDaySaver(date)
  const loading = stored === undefined
  const page = stored ?? emptyDayPage(date)
  const { left, right } = dayPageNumbers(date)
  const when = `${weekdayName(date)} ${longDate(date)}`

  return (
    <Spread
      left={
        <Page number={left} label={`Diary, ${when}`}>
          <DiaryPage page={page} saver={saver} loading={loading} />
        </Page>
      }
      right={
        <Page number={right} label={`Gratitude, ${when}`}>
          <GratitudePage page={page} saver={saver} loading={loading} />
        </Page>
      }
    />
  )
}
