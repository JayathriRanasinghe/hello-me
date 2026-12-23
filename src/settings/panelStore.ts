import { create } from 'zustand'

/** Whether the settings panel is open. Opened from the bottom bar (phones) or the header (desktop). */
export const useSettingsPanel = create<{ open: boolean; show: () => void; hide: () => void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}))
