import { useMemo, useState } from 'react'
import { Page, Spread } from '@/book'
import { useMonthDays, type ISOMonth } from '@/data'
import { monthName, today } from '@/lib/dates'
import { buildMonthly, goodThingsPageNumbers, pickMemory } from './buildMonthly'
import { JarPage } from './JarPage'
import { UnfoldedPage } from './UnfoldedPage'

/** The end-of-month gratitude jar spread. Mount with key={month}. */
export function GoodThingsSpread({ month }: { month: ISOMonth }) {
  const days = useMonthDays(month)
  const todayDate = today()
  const summary = useMemo(
    () => (days === undefined ? undefined : buildMonthly(month, days, todayDate)),
    [days, month, todayDate],
  )
  const [pickedIndex, setPickedIndex] = useState<number | null>(null)
  const goodThings = summary?.goodThings ?? []
  const picked = pickedIndex !== null && pickedIndex < goodThings.length ? goodThings[pickedIndex] : null

  const monthWord = monthName(month).split(' ')[0]
  const { left, right } = goodThingsPageNumbers(month)

  return (
    <Spread
      left={
        <Page number={left} label={`Good things, ${monthName(month)}`}>
          <JarPage
            monthWord={monthWord}
            summary={summary}
            picked={picked}
            onPick={() => setPickedIndex((prev) => pickMemory(goodThings.length, prev))}
          />
        </Page>
      }
      right={
        <Page number={right} label={`Unfolded from the jar, ${monthName(month)}`}>
          <UnfoldedPage summary={summary} picked={picked} />
        </Page>
      }
    />
  )
}
