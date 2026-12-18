import { useId } from 'react'
import type { Mood } from '@/data'
import { MOODS, moodLabel } from './moods'

interface MoodPickerProps {
  value: Mood | null
  onChange: (mood: Mood) => void
  disabled?: boolean
}

/** Five small circles; a native radio group underneath, so arrow keys work. */
export function MoodPicker({ value, onChange, disabled }: MoodPickerProps) {
  const id = useId()
  return (
    <div className="flex flex-wrap items-center gap-x-2">
      <span id={`${id}-label`}>Mood</span>
      <div role="radiogroup" aria-labelledby={`${id}-label`} className="flex">
        {MOODS.map((m) => {
          const checked = value === m.value
          return (
            <label key={m.value} className="group flex h-11 w-9 cursor-pointer items-center justify-center">
              <input
                type="radio"
                name={`${id}-mood`}
                value={m.value}
                checked={checked}
                disabled={disabled}
                onChange={() => onChange(m.value)}
                className="peer sr-only"
              />
              <span className="sr-only">{m.label}</span>
              <span
                aria-hidden="true"
                className={`block size-4 rounded-full border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-diary ${
                  checked ? 'border-poya bg-poya' : 'border-muted/70 group-hover:bg-poya/30'
                }`}
              />
            </label>
          )
        })}
      </div>
      <span className="min-w-12 font-semibold text-ink" aria-hidden="true">
        {moodLabel(value)}
      </span>
    </div>
  )
}
