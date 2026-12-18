import type { Mood } from '@/data'

export const MOODS: readonly { value: Mood; label: string }[] = [
  { value: 1, label: 'Low' },
  { value: 2, label: 'Meh' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Great' },
]

export function moodLabel(mood: Mood | null): string {
  return MOODS.find((m) => m.value === mood)?.label ?? ''
}
