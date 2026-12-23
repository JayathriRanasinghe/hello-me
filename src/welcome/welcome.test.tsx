import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WelcomeGuide } from './WelcomeGuide'
import { useWelcome, WELCOMED_KEY } from './welcomeStore'

beforeEach(() => {
  localStorage.clear()
  useWelcome.setState({ open: true, step: 0 })
})

describe('WelcomeGuide', () => {
  it('walks through the steps and starts writing at the end', () => {
    const onStart = vi.fn()
    render(<WelcomeGuide onStart={onStart} onOpenSettings={() => {}} />)
    expect(screen.getByRole('dialog', { name: 'Hello, and welcome' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Turning the pages' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { name: 'Hello, and welcome' })).toBeInTheDocument()

    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start writing' }))
    expect(onStart).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(WELCOMED_KEY)).not.toBeNull()
  })

  it('opens Settings from the last step', () => {
    const onOpenSettings = vi.fn()
    useWelcome.setState({ open: true, step: 4 })
    render(<WelcomeGuide onStart={() => {}} onOpenSettings={onOpenSettings} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open Settings' }))
    expect(onOpenSettings).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('can be skipped, and is remembered', () => {
    render(<WelcomeGuide onStart={() => {}} onOpenSettings={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(WELCOMED_KEY)).not.toBeNull()
  })

  it('steps with the arrow keys without the book seeing them', () => {
    const outside = vi.fn()
    window.addEventListener('keydown', outside)
    render(<WelcomeGuide onStart={() => {}} onOpenSettings={() => {}} />)
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'ArrowRight' })
    expect(screen.getByRole('heading', { name: 'Turning the pages' })).toBeInTheDocument()
    expect(outside).not.toHaveBeenCalled()
    window.removeEventListener('keydown', outside)
  })

  it('stays closed once seen, and Settings can show it again', () => {
    useWelcome.setState({ open: false })
    render(<WelcomeGuide onStart={() => {}} onOpenSettings={() => {}} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    act(() => useWelcome.getState().show())
    expect(screen.getByRole('heading', { name: 'Hello, and welcome' })).toBeInTheDocument()
  })
})
