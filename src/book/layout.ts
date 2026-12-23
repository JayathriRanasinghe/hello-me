/** Logical sizes of the book, in px before scaling. */
export const PAGE_W = 560
export const PAGE_H = 720
/** Book height plus room for the ribbon hanging below the spine. */
export const FRAME_H = 780
/** Real (unscaled) width of the side-tab column to the right of the book. */
export const TAB_COLUMN = 64
export const MAX_SCALE = 1.25

/** Page-turn timing: the route swaps at MID, the leaf is removed at END. */
export const FLIP_MID_MS = 380
export const FLIP_END_MS = 820

/** Smallest on-screen size of a touch target, in CSS px. */
export const MIN_TARGET = 46

/**
 * Notepad mode (viewport under 900px): the book becomes a top-bound notepad drawn at real size.
 * The page is fluid: viewport width minus NOTEPAD_DESK each side, at most NOTEPAD_MAX_W wide and
 * NOTEPAD_MAX_H tall; its height fills the space between the header and the bottom bar.
 */
export const NOTEPAD_MAX_W = 560
export const NOTEPAD_MAX_H = 900
export const NOTEPAD_DESK = 12

/**
 * Notepad page-turn timing. The leaf is blank paper, so the content swaps while the leaf covers
 * the page: right away when it lifts off (next), once it has landed, about halfway (previous),
 * after which it fades into the page.
 */
export const NOTEPAD_SWAP_NEXT_MS = 40
export const NOTEPAD_SWAP_PREV_MS = 400
