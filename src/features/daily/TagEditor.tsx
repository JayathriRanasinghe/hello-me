import { useState } from 'react'
import { addTag, MAX_TAG_LENGTH, removeTag } from './tags'

interface TagEditorProps {
  tags: string[]
  onChange: (tags: string[]) => void
  disabled?: boolean
}

/** Tags as chips. Type and press Enter or a comma to add; each chip has its own remove button. */
export function TagEditor({ tags, onChange, disabled }: TagEditorProps) {
  const [text, setText] = useState('')

  const commit = () => {
    if (!text.trim()) return
    const next = addTag(tags, text)
    setText('')
    if (next.length !== tags.length) onChange(next)
  }

  return (
    <ul
      aria-label="Tags"
      className="flex max-h-[96px] shrink-0 flex-wrap items-center gap-2 overflow-y-auto py-1 [scrollbar-width:none]"
    >
      {tags.map((tag) => (
        <li
          key={tag}
          className="flex h-8 max-w-full items-center rounded-full bg-chip pl-3.5 text-[13px] font-medium text-ink @max-[27rem]/page:text-sm"
        >
          {tag}
          <button
            type="button"
            disabled={disabled}
            aria-label={`Remove tag ${tag}`}
            onClick={() => onChange(removeTag(tags, tag))}
            className="-my-1.5 flex h-11 w-9 cursor-pointer items-center justify-center rounded-full text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-diary"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              aria-hidden="true"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M2 2l8 8M10 2l-8 8" />
            </svg>
          </button>
        </li>
      ))}
      <li>
        <input
          type="text"
          value={text}
          disabled={disabled}
          maxLength={MAX_TAG_LENGTH + 8}
          aria-label="Add a tag (press Enter)"
          placeholder="+ tag"
          autoComplete="off"
          onChange={(e) => {
            const v = e.target.value
            if (v.includes(',')) {
              const next = v.split(',').reduce<string[]>((acc, part) => addTag(acc, part), tags)
              setText('')
              if (next.length !== tags.length) onChange(next)
            } else setText(v)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit()
            }
          }}
          onBlur={commit}
          className="h-8 w-28 rounded-full @max-[27rem]/page:text-sm border-[1.5px] border-dashed border-muted/60 bg-transparent px-3.5 text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-solid focus:border-muted"
        />
      </li>
    </ul>
  )
}
