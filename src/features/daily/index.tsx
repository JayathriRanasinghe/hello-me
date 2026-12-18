import { Navigate, useParams } from 'react-router'
import { isValidDate, today } from '@/lib/dates'
import { DaySpread } from './DaySpread'

/** /day/:date — the diary and gratitude spread for one day (today or any past day). */
export function DayRoute() {
  const { date = '' } = useParams()
  if (!isValidDate(date) || date > today()) return <Navigate to="/today" replace />
  return <DaySpread key={date} date={date} />
}
