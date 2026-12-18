/** Pure helpers for the notepad's vertical swipe-to-turn gesture. */

export type SwipeDirection = 'next' | 'prev'

export interface SwipeSample {
  /** Horizontal travel in px (end − start). */
  dx: number
  /** Vertical travel in px (end − start); negative is up. */
  dy: number
  /** Duration of the gesture in ms. */
  ms: number
}

/** Shortest vertical travel that counts as a swipe. */
export const SWIPE_MIN_DISTANCE = 60
/** Slowest gesture that still counts as a swipe (a slow drag is reading, not turning). */
export const SWIPE_MAX_MS = 700
/** The swipe must be at least this many times more vertical than horizontal. */
export const SWIPE_VERTICAL_RATIO = 1.5

/** Classifies a finished gesture: swipe up turns to the next page, swipe down to the previous one. */
export function classifySwipe({ dx, dy, ms }: SwipeSample): SwipeDirection | null {
  if (![dx, dy, ms].every(Number.isFinite)) return null
  if (ms < 0 || ms > SWIPE_MAX_MS) return null
  if (Math.abs(dy) < SWIPE_MIN_DISTANCE) return null
  if (Math.abs(dy) < Math.abs(dx) * SWIPE_VERTICAL_RATIO) return null
  return dy < 0 ? 'next' : 'prev'
}

/** Which ways something between `target` and `boundary` (inclusive) can still scroll vertically. */
export interface ScrollRoom {
  /** Content can move down (scrollTop > 0): a downward swipe or ArrowUp would scroll it. */
  up: boolean
  /** Content can move up: an upward swipe or ArrowDown would scroll it. */
  down: boolean
}

function scrollsY(el: Element): boolean {
  const overflow = getComputedStyle(el).overflowY
  return (overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight + 1
}

export function scrollRoom(target: EventTarget | null, boundary: Element | null): ScrollRoom {
  const room: ScrollRoom = { up: false, down: false }
  let el: Element | null = target instanceof Element ? target : null
  while (el) {
    if (scrollsY(el)) {
      if (el.scrollTop > 0) room.up = true
      if (el.scrollTop + el.clientHeight < el.scrollHeight - 1) room.down = true
    }
    if (el === boundary) break
    el = el.parentElement
  }
  return room
}

/** True when turning in `dir` would steal a scroll the reader could still make. */
export function scrollWins(dir: SwipeDirection, room: ScrollRoom): boolean {
  return dir === 'next' ? room.down : room.up
}
