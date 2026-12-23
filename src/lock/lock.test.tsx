import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { LockGate } from './LockGate'
import { LOCK_KEY, useLock } from './lockStore'
import { checkPasscode, hashPasscode, isValidPasscode, lockoutMs } from './passcode'

beforeEach(() => {
  localStorage.clear()
  useLock.setState({ config: null, locked: false, failures: { count: 0, until: 0 } })
})

describe('passcode', () => {
  it('accepts 4–8 digits only', () => {
    expect(isValidPasscode('1234')).toBe(true)
    expect(isValidPasscode('12345678')).toBe(true)
    for (const bad of ['123', '123456789', '12a4', '', ' 1234']) expect(isValidPasscode(bad)).toBe(false)
  })

  it('stores a salted hash, never the passcode, and checks it', async () => {
    const stored = await hashPasscode('2580')
    expect(JSON.stringify(stored)).not.toContain('2580')
    expect(await checkPasscode('2580', stored)).toBe(true)
    expect(await checkPasscode('2581', stored)).toBe(false)
    expect(await checkPasscode('25800', stored)).toBe(false)
    expect((await hashPasscode('2580')).salt).not.toBe(stored.salt)
  })

  it('pauses after five misses, longer each time, up to 15 minutes', () => {
    expect(lockoutMs(4)).toBe(0)
    expect(lockoutMs(5)).toBe(30_000)
    expect(lockoutMs(6)).toBe(60_000)
    expect(lockoutMs(30)).toBe(15 * 60_000)
  })
})

describe('lock store', () => {
  it('locks, rejects a wrong code, unlocks with the right one', async () => {
    await useLock.getState().setPasscode('1357')
    expect(JSON.parse(localStorage.getItem(LOCK_KEY)!).passcode.hash).toBeTruthy()
    useLock.getState().lockNow()
    expect(useLock.getState().locked).toBe(true)
    expect(await useLock.getState().unlock('0000')).toBe('wrong')
    expect(useLock.getState().locked).toBe(true)
    expect(await useLock.getState().unlock('1357')).toBe('ok')
    expect(useLock.getState().locked).toBe(false)
  })

  it('refuses tries while paused, even the right code', async () => {
    await useLock.getState().setPasscode('1357')
    useLock.setState({ locked: true, failures: { count: 5, until: Date.now() + 30_000 } })
    expect(await useLock.getState().unlock('1357')).toBe('wait')
    expect(useLock.getState().locked).toBe(true)
  })

  it('turning off removes the passcode', async () => {
    await useLock.getState().setPasscode('1357')
    useLock.getState().disable()
    expect(localStorage.getItem(LOCK_KEY)).toBeNull()
    expect(useLock.getState().config).toBeNull()
  })
})

describe('LockGate', () => {
  it('shows nothing of the journal until the passcode is entered', async () => {
    await useLock.getState().setPasscode('2468')
    act(() => useLock.getState().lockNow())
    render(
      <LockGate>
        <p>my secret diary</p>
      </LockGate>,
    )
    expect(screen.queryByText('my secret diary')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'hello, me' })).toBeInTheDocument()

    for (const d of '2468') fireEvent.click(screen.getByRole('button', { name: d }))
    await waitFor(() => expect(screen.getByText('my secret diary')).toBeInTheDocument())
  })

  it('shakes and clears on a wrong passcode typed on the keyboard', async () => {
    await useLock.getState().setPasscode('2468')
    act(() => useLock.getState().lockNow())
    render(
      <LockGate>
        <p>my secret diary</p>
      </LockGate>,
    )
    for (const d of '1111') fireEvent.keyDown(window, { key: d })
    await waitFor(() => expect(screen.getByText('Wrong passcode')).toBeInTheDocument())
    expect(screen.queryByText('my secret diary')).not.toBeInTheDocument()
  })

  it('renders the app straight away when there is no lock', () => {
    render(
      <LockGate>
        <p>my diary</p>
      </LockGate>,
    )
    expect(screen.getByText('my diary')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
