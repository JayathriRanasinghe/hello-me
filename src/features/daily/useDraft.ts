import { useCallback, useState } from 'react'

export interface Draft<T> {
  value: T
  set: (v: T) => void
  onFocus: () => void
  onBlur: () => void
}

/**
 * Local value of one field, fed by the live database value. While the field is
 * focused, or one of our own saves is still on its way, changes from the
 * database are noted but not applied, so a re-render caused by our own save
 * never replaces what the person is typing.
 */
export function useDraft<T>(
  external: T,
  isBusy: () => boolean,
  same: (a: T, b: T) => boolean = Object.is,
): Draft<T> {
  const [value, setValue] = useState(external)
  const [seen, setSeen] = useState(external)
  const [focused, setFocused] = useState(false)

  if (!same(external, seen)) {
    setSeen(external)
    if (!focused && !isBusy()) setValue(external)
  }

  const onFocus = useCallback(() => setFocused(true), [])
  const onBlur = useCallback(() => setFocused(false), [])
  return { value, set: setValue, onFocus, onBlur }
}

export const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x, i) => x === b[i])
