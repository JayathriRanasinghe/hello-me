import { create } from 'zustand'

/** Which page of a spread is showing when the book is one page wide (narrow screens). */
export type Half = 'left' | 'right'
export type TurnDirection = 'next' | 'prev'

/** A page turn: either to another route (`to`) or to the other half of the current spread (`half`). */
export interface TurnRequest {
  dir: TurnDirection
  /** Opening or closing the cover: the turning leaf is sage cloth instead of paper. */
  cover: boolean
  to?: string
  half?: Half
}

export interface Turn extends TurnRequest {
  id: number
}

interface BookState {
  half: Half
  /** Current scale of the book on screen (logical px to CSS px). */
  scale: number
  /** The page turn in progress, if any. */
  turn: Turn | null
  setHalf: (half: Half) => void
  setScale: (scale: number) => void
  /** Starts a page turn. Returns false (and does nothing) while another turn is running. */
  startTurn: (request: TurnRequest) => boolean
  endTurn: (id: number) => void
}

let nextId = 1

export const useBookStore = create<BookState>()((set, get) => ({
  half: 'left',
  scale: 1,
  turn: null,
  setHalf: (half) => set({ half }),
  setScale: (scale) => set({ scale }),
  startTurn: (request) => {
    if (get().turn) return false
    set({ turn: { ...request, id: nextId++ } })
    return true
  },
  endTurn: (id) => {
    if (get().turn?.id === id) set({ turn: null })
  },
}))
