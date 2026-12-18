import type { ISODate, ISOMonth } from '@/data/models'

/** Every URL in the book. Build links with these, never by hand. */
export const paths = {
  cover: '/',
  contents: '/contents',
  vision: (year: number) => `/vision/${year}`,
  letters: '/letters',
  today: '/today',
  day: (date: ISODate) => `/day/${date}`,
  goodThings: (month: ISOMonth) => `/good-things/${month}`,
  calendar: (month: ISOMonth) => `/calendar/${month}`,
} as const
