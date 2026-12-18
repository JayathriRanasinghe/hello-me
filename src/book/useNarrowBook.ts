import { useSyncExternalStore } from 'react'

/** Below this viewport width the book shows one page at a time. */
export const NARROW_QUERY = '(max-width: 899.98px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function mediaList(query: string): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(query)
    : null
}

function subscribe(onChange: () => void): () => void {
  const list = mediaList(NARROW_QUERY)
  list?.addEventListener('change', onChange)
  return () => list?.removeEventListener('change', onChange)
}

/** True when the book is one page wide (viewport under 900px). */
export function useNarrowBook(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => mediaList(NARROW_QUERY)?.matches ?? false,
    () => false,
  )
}

export function prefersReducedMotion(): boolean {
  return mediaList(REDUCED_MOTION_QUERY)?.matches ?? false
}
