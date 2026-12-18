import type { CSSProperties } from 'react'
import type { VisionItem } from '@/data/models'
import { CATEGORY_LABEL, CATEGORY_STYLE, dreamFontSize, tileLook } from './vision'

interface DreamTileProps {
  item: VisionItem
  /** Position on the board (0–5): picks the tilt and the washi tape. */
  index: number
  wide: boolean
  onEdit: () => void
}

/** A pinned pastel card with a strip of washi tape. Click to edit. */
export function DreamTile({ item, index, wide, onEdit }: DreamTileProps) {
  const style = CATEGORY_STYLE[item.category]
  const look = tileLook(index)
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={`${CATEGORY_LABEL[item.category]}: ${item.text}. Edit this dream`}
      className={`relative box-border min-w-0 cursor-pointer overflow-visible p-[26px_18px_18px] text-left @max-[27rem]/page:p-[22px_14px_14px] text-ink shadow-[0_4px_10px_rgb(0_0_0/.15)] transition-transform hover:scale-[1.02] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ink ${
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
        className="absolute -top-2.5 h-5 bg-white/60"
        style={{ left: look.tapeLeft, width: wide ? 70 : 60, transform: `rotate(${look.tapeRotate}deg)` }}
      />
      <span
        className="block font-sans text-xs font-semibold tracking-[.12em] uppercase"
        style={{ color: style.label }}
      >
        {CATEGORY_LABEL[item.category]}
      </span>
      <span className="mt-2 line-clamp-3 block font-hand text-(length:--dream-fs) leading-[1.1] break-words @max-[27rem]/page:mt-1.5 @max-[27rem]/page:text-[length:max(20px,calc(var(--dream-fs)*0.8))]">
        {item.text}
      </span>
    </button>
  )
}
