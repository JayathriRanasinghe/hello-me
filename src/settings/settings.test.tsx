import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/auth'
import { useSyncStore } from '@/sync'
import { APPEARANCE_KEY, applyAppearance, loadAppearance, resolveMode, useAppearance } from './appearance'
import { useSettingsPanel } from './panelStore'
import { SettingsPanel } from './SettingsPanel'
import { SyncSection } from './SyncSection'

beforeEach(() => {
  localStorage.clear()
  useAppearance.setState({ theme: 'sage', mode: 'system' })
  useSettingsPanel.setState({ open: false })
})

describe('appearance', () => {
  it('falls back to the defaults for missing or bad saved values', () => {
    expect(loadAppearance()).toEqual({ theme: 'sage', mode: 'system' })
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ theme: 'neon', mode: 'dim' }))
    expect(loadAppearance()).toEqual({ theme: 'sage', mode: 'system' })
    localStorage.setItem(APPEARANCE_KEY, '{not json')
    expect(loadAppearance()).toEqual({ theme: 'sage', mode: 'system' })
  })

  it('keeps explicit light and dark as they are', () => {
    expect(resolveMode('light')).toBe('light')
    expect(resolveMode('dark')).toBe('dark')
  })

  it('puts theme and mode on <html>', () => {
    applyAppearance({ theme: 'ocean', mode: 'dark' })
    expect(document.documentElement.dataset.theme).toBe('ocean')
    expect(document.documentElement.dataset.mode).toBe('dark')
  })

  it('saves choices for the next visit', () => {
    act(() => {
      useAppearance.getState().setTheme('blush')
      useAppearance.getState().setMode('light')
    })
    expect(JSON.parse(localStorage.getItem(APPEARANCE_KEY)!)).toEqual({ theme: 'blush', mode: 'light' })
    expect(loadAppearance()).toEqual({ theme: 'blush', mode: 'light' })
  })
})

describe('SettingsPanel', () => {
  it('renders nothing while closed', () => {
    render(<SettingsPanel />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('changes theme and mode, and closes with Escape', () => {
    render(<SettingsPanel />)
    act(() => useSettingsPanel.getState().show())

    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Lavender' }))
    expect(document.documentElement.dataset.mode).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('lavender')
    expect(screen.getByRole('radio', { name: 'Lavender' })).toBeChecked()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('SyncSection', () => {
  const initialAuth = useAuthStore.getState()
  afterEach(() => {
    useAuthStore.setState(initialAuth, true)
    useSyncStore.setState({ status: 'local-only', lastSyncAt: null, message: null })
  })

  it('explains that sync is off when there is no client id', () => {
    useAuthStore.setState({ status: 'unconfigured', init: () => {} })
    render(<SyncSection />)
    expect(screen.getByText(/isn't switched on/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('offers Google sign-in when signed out', () => {
    const signIn = vi.fn()
    useAuthStore.setState({ status: 'signedOut', signIn, init: () => {} })
    render(<SyncSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }))
    expect(signIn).toHaveBeenCalled()
  })

  it('shows the account and sync state, and signs out', () => {
    const signOut = vi.fn()
    useAuthStore.setState({
      status: 'signedIn',
      user: { name: 'Asha', email: 'asha@example.com' },
      signOut,
      init: () => {},
    })
    useSyncStore.setState({ status: 'error', lastSyncAt: null, message: "Couldn't reach Google Drive." })
    render(<SyncSection />)
    expect(screen.getByText('asha@example.com')).toBeInTheDocument()
    expect(screen.getByText("Couldn't reach Google Drive.")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sync now' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalled()
  })
})
