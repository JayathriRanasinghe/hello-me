import { CONTENTS_PAGE } from '@/lib/pageNumbers'
import { Page, Spread, useBookNav } from '@/book'
import { today } from '@/lib/dates'
import { Bookplate } from './Bookplate'
import { contentsEntries } from './contents'

/** "/contents" — the bookplate inside the cover, and the contents page. */
export function ContentsRoute() {
  const { goTo } = useBookNav()
  const date = today()
  const entries = contentsEntries(date)

  return (
    <Spread
      left={
        <Page variant="cloth" label="Bookplate">
          <div className="flex h-full items-center justify-center">
            <Bookplate year={date.slice(0, 4)} />
          </div>
        </Page>
      }
      right={
        <Page number={CONTENTS_PAGE} label="Contents">
          <div className="flex h-full flex-col gap-[22px] text-ink @max-[27rem]/page:-mx-2 @max-[27rem]/page:gap-3.5 @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:px-2">
            <h2 className="text-center font-serif text-[38px] font-semibold @max-[27rem]/page:text-[30px]">
              Contents
            </h2>
            <div aria-hidden="true" className="mx-auto -mt-1.5 mb-1.5 h-px w-[60px] bg-line-strong" />
            <nav aria-label="Contents">
              <ul className="flex flex-col gap-[22px] @max-[27rem]/page:gap-2">
                {entries.map((e) => (
                  <li key={e.label}>
                    <button
                      type="button"
                      onClick={() => goTo(e.path)}
                      aria-label={`${e.label}, page ${e.page}`}
                      className="group flex min-h-12 w-full cursor-pointer items-baseline gap-2.5 rounded bg-transparent p-0 text-left font-serif text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
                    >
                      <span className="min-w-0 text-[26px] font-semibold group-hover:underline @max-[27rem]/page:text-[22px]">
                        {e.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="min-w-4 grow -translate-y-1.5 border-b-2 border-dotted border-line-strong"
                      />
                      <span className="shrink-0 text-[22px] text-muted italic @max-[27rem]/page:text-[20px]">
                        {e.page}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            <p className="mt-auto text-center font-serif text-[22px] leading-[1.4] text-muted italic @max-[27rem]/page:text-[18px]">
              One page a day. Three good things.
              <br />
              One honest letter, now and then.
            </p>
          </div>
        </Page>
      }
    />
  )
}
