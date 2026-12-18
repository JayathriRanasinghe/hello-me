import { Navigate, useParams } from 'react-router'
import { paths } from '@/app/paths'
import { isValidMonth, monthOf, today } from '@/lib/dates'
import { GoodThingsSpread } from './GoodThingsSpread'

/** /good-things/:month — the month's gratitude jar. */
export function GoodThingsRoute() {
  const { month = '' } = useParams()
  const current = monthOf(today())
  if (!isValidMonth(month) || month > current) return <Navigate to={paths.goodThings(current)} replace />
  return <GoodThingsSpread key={month} month={month} />
}
