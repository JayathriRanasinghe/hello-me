import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AccountMenu } from './AccountMenu'
import { useAuthStore } from './authStore'
import { SyncStatus } from '@/sync/SyncStatus'
import { useSyncStore } from '@/sync/syncStore'

const initial = useAuthStore.getState()
afterEach(() => {
  cleanup()
  useAuthStore.setState(initial, true)
  useSyncStore.setState({ status: 'local-only', lastSyncAt: null, message: null })
})

describe('AccountMenu', () => {
  it('says sync is not set up when there is no client id', () => {
    useAuthStore.setState({ status: 'unconfigured' })
    render(<AccountMenu />)
    expect(screen.getByText('Sync not set up')).toHaveAttribute(
      'title',
      expect.stringContaining('VITE_GOOGLE_CLIENT_ID'),
    )
  })

  it('offers Google sign-in when signed out', () => {
    const signIn = vi.fn()
    useAuthStore.setState({ status: 'signedOut', signIn, init: () => {} })
    render(<AccountMenu />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }))
    expect(signIn).toHaveBeenCalled()
  })

  it('opens an account menu that Escape closes, returning focus', () => {
    const signOut = vi.fn()
    useAuthStore.setState({
      status: 'signedIn',
      user: { name: 'Asha', email: 'asha@example.com' },
      signOut,
      init: () => {},
    })
    render(<AccountMenu />)
    const avatar = screen.getByRole('button', { name: 'Account: Asha' })
    expect(avatar).toHaveTextContent('A')
    fireEvent.click(avatar)
    expect(avatar).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('asha@example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sync now' })).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText('asha@example.com')).not.toBeInTheDocument()
    expect(avatar).toHaveFocus()

    fireEvent.click(avatar)
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalled()
  })
})

describe('SyncStatus', () => {
  it.each([
    ['local-only', 'Saved on this device'],
    ['syncing', 'Syncing…'],
    ['synced', 'Saved to your Google Drive'],
    ['offline', 'Offline — saved on this device'],
    ['error', "Couldn't sync — will retry"],
  ] as const)('%s', (status, text) => {
    useSyncStore.setState({ status })
    render(<SyncStatus />)
    expect(screen.getByRole('status')).toHaveTextContent(text)
  })
})
