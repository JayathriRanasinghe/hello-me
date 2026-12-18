import { Navigate } from 'react-router'
import { today } from '@/lib/dates'
import { paths } from './paths'

/** /today → today's day spread (Sri Lanka time). */
export function TodayRedirect() {
  return <Navigate to={paths.day(today())} replace />
}
