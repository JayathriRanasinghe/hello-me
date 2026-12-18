import { LETTERS_PAGES } from '@/lib/pageNumbers'
import { Page, Spread } from '@/book'
import { useLetters } from '@/data'
import { FutureSelfPage } from './FutureSelfPage'
import { PastSelfPage } from './PastSelfPage'

/** "/letters" — letters to my past self (left) and sealed letters to my future self (right). */
export function LettersRoute() {
  const letters = useLetters()
  return (
    <Spread
      left={
        <Page number={LETTERS_PAGES.left} label="Letters to my past self">
          <PastSelfPage letters={letters} />
        </Page>
      }
      right={
        <Page number={LETTERS_PAGES.right} label="Letters to my future self">
          <FutureSelfPage letters={letters} />
        </Page>
      }
    />
  )
}
