import { ClosedCover, useBookNav } from '@/book'
import { today } from '@/lib/dates'
import { SproutArt } from './SproutArt'

/**
 * "/" — the closed book: the Sage linen cover with its elastic strap.
 *
 * The cover fills whatever ClosedCover gives it (560×720 on desktop, roughly 340×520 to 560×780 on a phone).
 * Sizes that scale use `min(desktop px, n·cqw)` against the cover's own width, so at 560px wide they are exactly
 * the desktop values. The title block, tagline and button hang from the bottom edge, the pill and sprout from the
 * top, so taller or shorter covers only change the gap between them. The button and tagline keep their size
 * (tap target, readability); only the gaps around them shrink.
 */
export function CoverRoute() {
  const { next } = useBookNav()
  const year = today().slice(0, 4)

  return (
    <ClosedCover>
      <div
        className="@container/cover relative h-full w-full overflow-hidden rounded-[6px_22px_22px_6px] text-forest"
        style={{
          backgroundColor: 'var(--color-sage)',
          backgroundImage:
            'repeating-linear-gradient(0deg, rgb(255 255 255 / .06) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, rgb(0 0 0 / .035) 0 1px, transparent 1px 4px)',
        }}
      >
        {/* spine shadow */}
        <div aria-hidden="true" className="absolute top-0 left-0 h-full w-[22px] bg-forest/12" />
        <SproutArt className="absolute top-[min(70px,12.5cqw)] right-[max(-40px,-7.15cqw)] h-auto w-[min(300px,53.6cqw)]" />
        <p className="absolute top-[min(56px,10cqw)] left-[min(60px,10.72cqw)] rounded-full bg-cream px-4 py-2 font-sans text-[13px] font-semibold tracking-[.1em] uppercase">
          {year} · Volume one
        </p>
        <h2 className="absolute bottom-[calc(min(52px,9.3cqw)_+_72px_+_min(40px,7.15cqw)_+_min(32px,5.72cqw))] left-[min(56px,10cqw)] font-serif text-[min(104px,18.58cqw)] leading-[.95] font-medium tracking-[-.02em] italic">
          hello,
          <br />
          me
        </h2>
        <p className="absolute bottom-[calc(min(52px,9.3cqw)_+_48px_+_min(40px,7.15cqw))] left-[min(60px,10.72cqw)] font-sans text-base font-medium">
          Grow a little, every day.
        </p>
        <button
          type="button"
          onClick={next}
          className="absolute bottom-[min(52px,9.3cqw)] left-[min(58px,10.36cqw)] h-12 cursor-pointer rounded-full bg-forest px-[26px] font-sans text-[15px] font-semibold text-cream shadow-sm transition-colors hover:brightness-125 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cream"
        >
          Open the book
        </button>
        {/* elastic strap */}
        <div
          aria-hidden="true"
          className="absolute top-0 right-[min(64px,11.43cqw)] h-full w-4 bg-forest shadow-[-2px_0_4px_rgb(0_0_0/.2)]"
        />
      </div>
    </ClosedCover>
  )
}
