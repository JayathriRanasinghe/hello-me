import type { ReactNode } from 'react'

/** A small line drawing for each step, in the cover's forest green. */
export function Art({ children }: { children: ReactNode }) {
  return (
    <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden="true" className="text-button">
      {children}
    </svg>
  )
}
