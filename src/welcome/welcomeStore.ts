import { create } from 'zustand'

/** Set once the guide has been finished or skipped; a Hello, Me key, so "remove from this device" clears it. */
export const WELCOMED_KEY = 'hello-me:welcomed'

function seen(): boolean {
  try {
    return localStorage.getItem(WELCOMED_KEY) !== null
  } catch {
    return true // storage blocked: don't greet on every visit
  }
}

interface WelcomeState {
  open: boolean
  step: number
  /** Opens the guide at its first step (Settings → Show the guide). */
  show: () => void
  /** Closes it and remembers that it was seen. */
  done: () => void
  go: (step: number) => void
}

export const useWelcome = create<WelcomeState>((set) => ({
  open: !seen(),
  step: 0,
  show: () => set({ open: true, step: 0 }),
  done: () => {
    try {
      localStorage.setItem(WELCOMED_KEY, new Date().toISOString())
    } catch {
      // nothing to remember it in
    }
    set({ open: false })
  },
  go: (step) => set({ step }),
}))
