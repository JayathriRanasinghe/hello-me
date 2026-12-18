import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const next = vi.hoisted(() => vi.fn())

vi.mock('@/book', () => ({
  ClosedCover: ({ children }: { children: React.ReactNode }) => (
    <section aria-label="Cover">{children}</section>
  ),
  useBookNav: () => ({ next }),
}))

import { CoverRoute } from './index'

describe('CoverRoute', () => {
  afterEach(cleanup)

  it('fills the cover panel as a size container instead of a fixed 560×720 box', () => {
    render(<CoverRoute />)
    const root = screen.getByRole('region', { name: 'Cover' }).firstElementChild as HTMLElement
    expect(root.className).toContain('@container/cover')
    expect(root.className).toContain('h-full')
    expect(root.className).toContain('w-full')
    expect(root.className).not.toMatch(/\b[hw]-\[\d+px\]/)
  })

  it('opens the book', () => {
    render(<CoverRoute />)
    expect(screen.getByRole('heading', { name: /hello,\s*me/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open the book' }))
    expect(next).toHaveBeenCalledOnce()
  })
})
