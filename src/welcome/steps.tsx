import type { ReactNode } from 'react'
import { stroke } from './stroke'
import { Art } from './WelcomeArt'

export interface Step {
  title: string
  body: ReactNode
  art: ReactNode
}

export function steps(narrow: boolean): Step[] {
  return [
    {
      title: 'Hello, and welcome',
      body: (
        <>
          Hello, Me is a little book for your year. A page for every day, a vision board, and letters to
          yourself. Everything you write stays on this device unless you choose to back it up.
        </>
      ),
      art: (
        <Art>
          <path {...stroke} d="M60 88V40" />
          <path {...stroke} d="M60 64c-16 0-25-10-27-25 15 1 26 10 27 25Z" />
          <path {...stroke} d="M60 46c0-15 9-24 24-26-1 15-10 24-24 26Z" />
          <circle
            cx="60"
            cy="14"
            r="6"
            style={{ fill: 'var(--color-paper)' }}
            stroke="currentColor"
            strokeWidth="3"
          />
        </Art>
      ),
    },
    {
      title: 'Turning the pages',
      body: narrow ? (
        <>
          Swipe <b>up</b> for the next page and <b>down</b> to go back, or use <b>Next</b> and <b>Previous</b>{' '}
          at the bottom. The buttons below them jump straight to a section, like Today or Vision.
        </>
      ) : (
        <>
          Click <b>Next page</b> and <b>Previous page</b> below the book, the folded page corners, or use the{' '}
          <b>← →</b> keys. The coloured tabs on the right jump straight to a section.
        </>
      ),
      art: (
        <Art>
          <path {...stroke} d="M60 20c-12-8-30-9-44-6v62c14-3 32-2 44 6 12-8 30-9 44-6V14c-14-3-32-2-44 6Z" />
          <path {...stroke} d="M60 20v62" />
          <path {...stroke} d="M76 44h18m-6-6 6 6-6 6" />
        </Art>
      ),
    },
    {
      title: 'Two pages for each day',
      body: (
        <>
          On the left, your <b>diary</b>: how you feel, and what happened. On the right,{' '}
          <b>three good things</b> and someone to thank. Write as much or as little as you like. It saves as
          you type. On a hard day, one line is enough.
        </>
      ),
      art: (
        <Art>
          <rect {...stroke} x="14" y="14" width="44" height="68" rx="4" />
          <rect {...stroke} x="62" y="14" width="44" height="68" rx="4" />
          <path {...stroke} d="M22 32h28M22 44h28M22 56h20" />
          <path {...stroke} d="M70 30h4M80 30h18M70 44h4M80 44h18M70 58h4M80 58h18" />
        </Art>
      ),
    },
    {
      title: 'Dreams and letters',
      body: (
        <>
          At the front of the book: a <b>vision board</b> for the year, where you can stamp a dream{' '}
          <b>done</b>, and <b>letters</b> to your past and future self. A letter to the future stays sealed
          until the day you choose.
        </>
      ),
      art: (
        <Art>
          <path {...stroke} d="M34 18l7 14 15 2-11 10 3 15-14-8-14 8 3-15-11-10 15-2Z" />
          <rect {...stroke} x="66" y="44" width="44" height="32" rx="3" />
          <path {...stroke} d="M66 47l22 16 22-16" />
        </Art>
      ),
    },
    {
      title: 'Settings',
      body: narrow ? (
        <>
          Tap <b>Settings</b> at the bottom right to sign in with Google and keep a private copy in your own
          Drive, download a backup, set a passcode, or pick a theme and dark mode.
        </>
      ) : (
        <>
          Click the <b>⚙</b> at the top right to sign in with Google and keep a private copy in your own
          Drive, download a backup, set a passcode, or pick a theme and dark mode.
        </>
      ),
      art: (
        <Art>
          <g transform="translate(36 24) scale(2)">
            <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </g>
        </Art>
      ),
    },
  ]
}
