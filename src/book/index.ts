/**
 * Public API of the book UI. Feature spreads import from '@/book' only.
 *
 *   <Spread left={<Page number={8}>…</Page>} right={<Page number={9}>…</Page>} />
 *   <ClosedCover>…cover art…</ClosedCover>          (cover route only)
 *   const { next, prev, goTo } = useBookNav()
 */
export { BookShell } from './BookShell'
export { Spread, type SpreadProps } from './Spread'
export { Page, type PageProps, type PageVariant } from './Page'
export { ClosedCover } from './ClosedCover'
export {
  useBookNav,
  neighbors,
  order,
  locationLabel,
  parseBookPath,
  canonicalPath,
  type BookNav,
  type BookPlace,
} from './navigation'
export { useNarrowBook } from './useNarrowBook'
