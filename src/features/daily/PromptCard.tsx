import { useId } from 'react'
import type { Draft } from './useDraft'

interface PromptCardProps {
  prompt: string
  answer: Draft<string>
  onChange: (value: string) => void
  onCommit: () => void
  disabled?: boolean
}

/** The yellow sticky note with the day's reflection prompt and a handwritten answer. */
export function PromptCard({ prompt, answer, onChange, onCommit, disabled }: PromptCardProps) {
  const id = useId()
  return (
    <div className="mt-1 flex shrink-0 -rotate-[1.5deg] flex-col gap-1.5 bg-sticky px-5 py-3.5 @max-[27rem]/page:px-4 @max-[27rem]/page:py-3 shadow-[0_6px_14px_rgba(0,0,0,.14)]">
      <div className="text-xs font-semibold tracking-[.12em] text-[#6B4A12] uppercase">Today's prompt</div>
      <label
        htmlFor={id}
        className="font-serif text-xl leading-snug font-semibold text-ink @max-[27rem]/page:text-lg"
      >
        {prompt}
      </label>
      <input
        id={id}
        type="text"
        value={answer.value}
        disabled={disabled}
        autoComplete="off"
        placeholder="Write a line…"
        onFocus={answer.onFocus}
        onBlur={() => {
          answer.onBlur()
          onCommit()
        }}
        onChange={(e) => {
          answer.set(e.target.value)
          onChange(e.target.value)
        }}
        className="min-w-0 border-b-[1.5px] border-dotted border-transparent bg-transparent font-hand text-2xl leading-tight text-ink outline-none placeholder:text-[#6B4A12]/70 focus:border-[#6B4A12]"
      />
    </div>
  )
}
