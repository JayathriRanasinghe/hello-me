import { useId } from 'react'
import type { DayPage, Mood } from '@/data'
import { longDate, weekdayName } from '@/lib/dates'
import { InlineField } from './InlineField'
import { MoodPicker } from './MoodPicker'
import { useDraft } from './useDraft'
import type { DaySaver } from './useDaySaver'

interface DiaryPageProps {
  page: DayPage
  saver: DaySaver
  loading: boolean
}

/** Left page: the day's heading, mood/weather/place and the diary entry on ruled lines. */
export function DiaryPage({ page, saver, loading }: DiaryPageProps) {
  const entryId = useId()
  const mood = useDraft<Mood | null>(page.mood, saver.isBusy)
  const weather = useDraft(page.weather, saver.isBusy)
  const place = useDraft(page.place, saver.isBusy)
  const entry = useDraft(page.entry, saver.isBusy)
  const weekday = weekdayName(page.date)
  const date = longDate(page.date)

  return (
    <div className="flex h-full min-h-0 flex-col gap-3.5 font-sans text-ink @max-[27rem]/page:gap-2.5 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto">
      <div className="text-xs font-semibold tracking-[.14em] text-muted uppercase">Diary</div>
      <div className="-mt-2.5 flex flex-wrap items-baseline justify-between gap-x-4 @max-[27rem]/page:-mt-1.5">
        <h2 className="font-serif text-[38px] leading-tight font-semibold text-diary @max-[27rem]/page:text-[30px]">
          {weekday}
        </h2>
        <div className="font-serif text-lg text-muted italic">{date}</div>
      </div>

      <div className="-my-2 text-[13px] text-muted @max-[27rem]/page:-my-1 @max-[27rem]/page:text-sm">
        <MoodPicker
          value={mood.value}
          disabled={loading}
          onChange={(m) => {
            mood.set(m)
            saver.queue({ mood: m }, true)
          }}
        />
      </div>
      <div className="flex gap-7 text-[13px] text-muted @max-[27rem]/page:text-sm @max-sm/page:flex-col @max-sm/page:gap-0">
        <InlineField
          label="Weather"
          placeholder="sunny, rainy…"
          draft={weather}
          disabled={loading}
          onChange={(v) => saver.queue({ weather: v })}
          onCommit={saver.flush}
        />
        <InlineField
          label="Place"
          placeholder="where were you?"
          draft={place}
          disabled={loading}
          onChange={(v) => saver.queue({ place: v })}
          onCommit={saver.flush}
        />
      </div>

      <label htmlFor={entryId} className="sr-only">
        Diary entry for {weekday} {date}
      </label>
      <textarea
        id={entryId}
        value={entry.value}
        disabled={loading}
        placeholder={loading ? '' : 'Dear diary…'}
        onFocus={entry.onFocus}
        onBlur={() => {
          entry.onBlur()
          saver.flush()
        }}
        onChange={(e) => {
          entry.set(e.target.value)
          saver.queue({ entry: e.target.value })
        }}
        className="ruled min-h-0 w-full flex-1 @max-[27rem]/page:min-h-[144px] resize-none overflow-y-auto bg-transparent font-hand text-[25px] leading-[36px] text-ink outline-none [background-attachment:local] placeholder:text-muted/70"
      />
    </div>
  )
}
