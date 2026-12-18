import { createBrowserRouter, Navigate } from 'react-router'
import { BookShell } from '@/book'
import { CoverRoute } from '@/features/cover'
import { ContentsRoute } from '@/features/contents'
import { VisionRoute } from '@/features/vision-board'
import { LettersRoute } from '@/features/letters'
import { DayRoute } from '@/features/daily'
import { GoodThingsRoute } from '@/features/good-things'
import { CalendarRoute } from '@/features/calendar'
import { paths } from './paths'
import { TodayRedirect } from './TodayRedirect'

/**
 * Book order (next/prev follow this):
 *   cover → contents → vision → letters → day pages → good things → calendar
 * Each route reads its own params (:year, :date, :month) and validates them.
 */
export const router = createBrowserRouter([
  {
    element: <BookShell />,
    children: [
      { path: paths.cover, element: <CoverRoute /> },
      { path: paths.contents, element: <ContentsRoute /> },
      { path: '/vision/:year', element: <VisionRoute /> },
      { path: paths.letters, element: <LettersRoute /> },
      { path: '/day/:date', element: <DayRoute /> },
      { path: '/good-things/:month', element: <GoodThingsRoute /> },
      { path: '/calendar/:month', element: <CalendarRoute /> },
      { path: '/today', element: <TodayRedirect /> },
      { path: '*', element: <Navigate to={paths.cover} replace /> },
    ],
  },
])
