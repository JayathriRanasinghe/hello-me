import type { CSSProperties } from 'react'
import type { VisionItem } from '@/data/models'
import { CATEGORY_LABEL, CATEGORY_STYLE, dreamFontSize, tileLook } from './vision'

interface DreamTileProps {
  item: VisionItem
  /** Position on the board: picks the tilt and the washi tape. */
  index: number
  wide: boolean
  onEdit: () => void
  onToggleDone: () => void
}

/**
 * A pinned pastel card with a strip of washi tape. Click the card to edit it; the round button in its
 * corner marks the dream as done, which stamps it. The card stays light in dark mode (`light-surface`).
 */
export function DreamTile({ item, index, wide, onEdit, onToggleDone }: DreamTileProps) {
  const style = CATEGORY_STYLE[item.category]
  const look = tileLook(index)
  const done = item.done === true
  return (
    <div
      className={`light-surface relative min-w-0 shadow-[0_4px_10px_rgb(0_0_0/.15)] transition-transform hover:scale-[1.02] ${
        wide ? 'col-span-2 h-[170px] @max-[27rem]/page:h-[140px]' : 'h-[180px] @max-[27rem]/page:h-[150px]'
      }`}
      style={
        {
          background: style.bg,
          transform: `rotate(${look.tilt}deg)`,
          '--dream-fs': `${dreamFontSize(item.text, wide)}px`,
        } as CSSProperties
      }
    >
      <span
        aria-hidden="true"
        className="absolute -top-2.5 z-10 h-5 bg-white/60"
        style={{ left: look.tapeLeft, width: wide ? 70 : 60, transform: `rotate(${look.tapeRotate}deg)` }}
      />
      <button
        type="button"
        onClick={onEdit}
        aria-label={`${CATEGORY_LABEL[item.category]}: ${item.text}${done ? ' (done)' : ''}. Edit this dream`}
        className="box-border block size-full cursor-pointer overflow-hidden bg-transparent p-[26px_18px_18px] pr-12 text-left text-ink focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ink @max-[27rem]/page:p-[22px_14px_14px] @max-[27rem]/page:pr-11"
      >
        <span
          className="block font-sans text-xs font-semibold tracking-[.12em] uppercase"
          style={{ color: style.label }}
        >
          {CATEGORY_LABEL[item.category]}
        </span>
        <span
          className={`mt-2 line-clamp-3 block font-hand text-(length:--dream-fs) leading-[1.1] break-words @max-[27rem]/page:mt-1.5 @max-[27rem]/page:text-[length:max(20px,calc(var(--dream-fs)*0.8))] ${
            done ? 'opacity-60' : ''
          }`}
        >
          {item.text}
        </span>
      </button>

      {done && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-12 bottom-3 -rotate-12 rounded-md border-[2.5px] border-calendar px-2 py-0.5 font-sans text-sm font-extrabold tracking-[.14em] text-calendar uppercase opacity-90"
        >
          Done
        </span>
      )}

      <button
        type="button"
        onClick={onToggleDone}
        aria-pressed={done}
        aria-label={done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
        title={done ? 'Mark as not done' : 'Mark as done'}
        className={`absolute right-2 bottom-2 grid size-9 cursor-pointer place-items-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
          done
            ? 'border-calendar bg-calendar text-white'
            : 'border-ink/35 bg-white/50 text-ink/40 hover:border-calendar hover:text-calendar'
        }`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </button>
    </div>
  )
}
