import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { VisionCategory } from '@/data/models'
import { CATEGORIES, CATEGORY_LABEL, CATEGORY_STYLE, MAX_DREAM_LENGTH } from './vision'

interface DreamEditorProps {
  initial?: { category: VisionCategory; text: string }
  onSave: (category: VisionCategory, text: string) => void
  onCancel: () => void
  /** Present when editing an existing dream. */
  onDelete?: () => void
}

/** Inline card for pinning or editing a dream. Covers the tiles of its page. */
export function DreamEditor({ initial, onSave, onCancel, onDelete }: DreamEditorProps) {
  const [category, setCategory] = useState<VisionCategory>(initial?.category ?? 'travel')
  const [text, setText] = useState(initial?.text ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const firstField = useRef<HTMLSelectElement>(null)
  const titleId = useId()
  const catId = useId()
  const textId = useId()

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    firstField.current?.focus()
    return () => opener?.focus?.()
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (trimmed) onSave(category, trimmed)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onCancel()
    }
  }

  const style = CATEGORY_STYLE[category]
  const button =
    'min-h-11 cursor-pointer rounded-full px-5 font-sans text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

  return (
    <form
      role="dialog"
      aria-labelledby={titleId}
      onSubmit={submit}
      onKeyDown={onKeyDown}
      className="light-surface absolute inset-x-0 top-0 z-10 flex flex-col gap-4 p-6 shadow-[0_8px_22px_rgb(0_0_0/.2)] @max-[27rem]/page:max-h-full @max-[27rem]/page:gap-3 @max-[27rem]/page:overflow-y-auto @max-[27rem]/page:p-4"
      style={{ background: style.bg }}
    >
      <h3 id={titleId} className="font-serif text-2xl font-semibold text-ink @max-[27rem]/page:text-[22px]">
        {onDelete ? 'Edit this dream' : 'Pin a dream'}
      </h3>
      <div className="flex flex-col gap-1">
        <label
          htmlFor={catId}
          className="font-sans text-xs font-semibold tracking-[.12em] uppercase"
          style={{ color: style.label }}
        >
          Category
        </label>
        <select
          id={catId}
          ref={firstField}
          value={category}
          onChange={(e) => setCategory(e.target.value as VisionCategory)}
          className="min-h-11 rounded border border-line-strong bg-paper px-3 font-sans text-[15px] text-ink"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label
          htmlFor={textId}
          className="font-sans text-xs font-semibold tracking-[.12em] uppercase"
          style={{ color: style.label }}
        >
          The dream
        </label>
        <textarea
          id={textId}
          value={text}
          maxLength={MAX_DREAM_LENGTH}
          rows={3}
          required
          placeholder="See the sunrise from the top of Sigiriya"
          onChange={(e) => setText(e.target.value)}
          className="resize-none rounded border border-line-strong bg-paper/80 px-3 py-1 font-hand text-[28px] @max-[27rem]/page:text-[24px] leading-[1.15] text-ink placeholder:text-muted"
        />
        <span className="self-end font-sans text-xs text-muted" aria-live="polite">
          {text.length}/{MAX_DREAM_LENGTH}
        </span>
      </div>

      {confirmDelete && onDelete ? (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <span className="font-sans text-[15px] font-medium text-ink">Take this dream off the board?</span>
          <button type="button" onClick={onDelete} className={`${button} bg-[#8E3046] text-white`}>
            Yes, remove it
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className={`${button} border border-ink bg-transparent text-ink`}
          >
            Keep it
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!text.trim()}
            className={`${button} bg-forest text-cream disabled:cursor-not-allowed disabled:opacity-60`}
          >
            Save
          </button>
          <button
            type="button"
            onClick={onCancel}
            className={`${button} border border-ink bg-transparent text-ink`}
          >
            Cancel
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className={`${button} ml-auto bg-transparent text-danger underline underline-offset-4`}
            >
              Delete
            </button>
          )}
        </div>
      )}
    </form>
  )
}
