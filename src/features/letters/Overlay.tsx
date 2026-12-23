import { useEffect, useId, useRef, type ReactNode } from 'react'

/**
 * A sheet of paper laid over one page: an inline, non-modal dialog. Focuses
 * its first field, closes on Escape, and gives focus back to its opener.
 */
export function Overlay({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const first = ref.current?.querySelector<HTMLElement>('input, textarea, select, button')
    first?.focus()
    return () => opener?.focus?.()
  }, [])

  return (
    <div
      ref={ref}
      role="dialog"
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        }
      }}
      className="absolute inset-0 z-10 flex flex-col gap-3 bg-paper @max-[27rem]/page:gap-2.5 @max-[27rem]/page:overflow-x-hidden @max-[27rem]/page:overflow-y-auto"
    >
      <h3
        id={titleId}
        className="shrink-0 font-serif text-2xl font-semibold text-letters @max-[27rem]/page:text-[22px]"
      >
        {title}
      </h3>
      {children}
    </div>
  )
}

export const pillButton =
  'min-h-11 cursor-pointer rounded-full px-[22px] font-sans text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60'
export const primaryButton = `${pillButton} bg-letters text-paper hover:brightness-110`
export const secondaryButton = `${pillButton} border border-ink bg-transparent text-ink hover:bg-chip/50`

/** Handwritten letter text on ruled lines; scrolls inside its own box. */
export const ruledText =
  'ruled bg-local min-h-0 grow overflow-y-auto @max-[27rem]/page:min-h-[108px] font-hand text-[25px] leading-[36px] whitespace-pre-line text-ink'
