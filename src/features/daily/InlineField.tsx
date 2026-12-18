import type { Draft } from './useDraft'

interface InlineFieldProps {
  label: string
  draft: Draft<string>
  onChange: (value: string) => void
  onCommit: () => void
  disabled?: boolean
  placeholder?: string
}

/** A small "Label value" pair that reads like writing on the page: no box, a dotted underline on focus. */
export function InlineField({ label, draft, onChange, onCommit, disabled, placeholder }: InlineFieldProps) {
  return (
    <label className="flex min-w-0 flex-1 items-baseline gap-2">
      <span className="shrink-0">{label}</span>
      <input
        type="text"
        value={draft.value}
        disabled={disabled}
        placeholder={placeholder}
        maxLength={60}
        autoComplete="off"
        onFocus={draft.onFocus}
        onBlur={() => {
          draft.onBlur()
          onCommit()
        }}
        onChange={(e) => {
          draft.set(e.target.value)
          onChange(e.target.value)
        }}
        className="min-w-0 flex-1 border-b-[1.5px] border-dotted border-transparent bg-transparent py-1 font-semibold text-ink outline-none placeholder:font-normal placeholder:text-muted/80 focus:border-muted"
      />
    </label>
  )
}
