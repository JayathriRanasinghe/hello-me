import { create } from 'zustand'

/**
 * How the book looks on this device: cover theme and light/dark paper.
 * Kept in localStorage, not in the journal database, so each device can look its own way and
 * index.html can apply it before the first paint (no flash of the wrong colours).
 */

export const THEMES = [
  { id: 'sage', name: 'Sage', cover: '#b7c9b3', accent: '#1e3324' },
  { id: 'ocean', name: 'Ocean', cover: '#a9c4d6', accent: '#17324a' },
  { id: 'blush', name: 'Blush', cover: '#e6bfc2', accent: '#4a1d2a' },
  { id: 'sunrise', name: 'Sunrise', cover: '#f0c58a', accent: '#4a2810' },
  { id: 'lavender', name: 'Lavender', cover: '#c9c0e4', accent: '#2c2452' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']
export type ColorMode = 'light' | 'dark' | 'system'

export interface Appearance {
  theme: ThemeId
  mode: ColorMode
}

/** Must match the key read by the inline script in index.html. */
export const APPEARANCE_KEY = 'hello-me:appearance'
export const DEFAULT_APPEARANCE: Appearance = { theme: 'sage', mode: 'system' }

const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v)
const isMode = (v: unknown): v is ColorMode => v === 'light' || v === 'dark' || v === 'system'

export function loadAppearance(): Appearance {
  try {
    const raw = JSON.parse(localStorage.getItem(APPEARANCE_KEY) ?? 'null') as Partial<Appearance> | null
    return {
      theme: isTheme(raw?.theme) ? raw.theme : DEFAULT_APPEARANCE.theme,
      mode: isMode(raw?.mode) ? raw.mode : DEFAULT_APPEARANCE.mode,
    }
  } catch {
    return { ...DEFAULT_APPEARANCE }
  }
}

function prefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
}

/** Light or dark, with "system" resolved against the device setting. */
export function resolveMode(mode: ColorMode): 'light' | 'dark' {
  return mode === 'system' ? (prefersDark() ? 'dark' : 'light') : mode
}

/** Put the appearance on <html> and the browser's theme-color. */
export function applyAppearance(a: Appearance, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = a.theme
  root.dataset.mode = resolveMode(a.mode)
  const accent = THEMES.find((t) => t.id === a.theme)?.accent
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', accent ?? '#1e3324')
}

interface AppearanceState extends Appearance {
  setTheme: (theme: ThemeId) => void
  setMode: (mode: ColorMode) => void
}

function save(a: Appearance) {
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(a))
  } catch {
    // Private mode or storage full: the choice still applies for this visit.
  }
  applyAppearance(a)
}

export const useAppearance = create<AppearanceState>((set, get) => ({
  ...loadAppearance(),
  setTheme: (theme) => {
    set({ theme })
    save({ theme, mode: get().mode })
  },
  setMode: (mode) => {
    set({ mode })
    save({ theme: get().theme, mode })
  },
}))

/** Apply the saved appearance now and follow the device's dark-mode switch while mode is "system". */
export function startAppearance(): () => void {
  applyAppearance(useAppearance.getState())
  if (typeof matchMedia !== 'function') return () => {}
  const query = matchMedia('(prefers-color-scheme: dark)')
  const onChange = () => {
    const s = useAppearance.getState()
    if (s.mode === 'system') applyAppearance(s)
  }
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
