import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data', () => ({ letterRepo: { save: vi.fn(() => Promise.resolve()) } }))

import { FutureSelfPage } from './FutureSelfPage'

describe('FutureSelfPage layout', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-18T06:00:00Z'))
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('keeps "Write a new letter" outside the part that scrolls on a short page', () => {
    render(<FutureSelfPage letters={[]} />)
    const heading = screen.getByRole('heading', { name: 'To my future self' })
    const button = screen.getByRole('button', { name: 'Write a new letter' })
    expect(heading.parentElement!.contains(button)).toBe(false)
    expect(button.parentElement).toBe(heading.parentElement!.parentElement)
  })

  it('lays the editor over the whole page, with its own scrolling', () => {
    render(<FutureSelfPage letters={[]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Write a new letter' }))
    const dialog = screen.getByRole('dialog', { name: 'Write to your future self' })
    expect(dialog.className).toContain('inset-0')
    expect(dialog.className).toContain('overflow-y-auto')
    expect(screen.getByRole('button', { name: 'Seal the letter' })).toBeInTheDocument()
  })

  it('shows only the loading line while letters load', () => {
    render(<FutureSelfPage letters={undefined} />)
    expect(screen.getByText('Finding your letters…')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
