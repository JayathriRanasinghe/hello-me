import type { ISODate } from '@/data'

/**
 * Warm, everyday reflection prompts for the sticky note on each day's
 * gratitude page. Kept neutral: no religion, no particular culture or place.
 */
export const PROMPTS: readonly string[] = [
  'What made you smile today?',
  'What did you learn today?',
  'Who made your day a little easier?',
  'What is something small you enjoyed today?',
  'What are you looking forward to tomorrow?',
  'What did you do today that you are proud of?',
  'What was the best thing you ate today?',
  'Which moment today would you like to remember?',
  'What made you laugh today?',
  'Who would you like to spend more time with?',
  'What is something kind you saw someone do?',
  'What was the most peaceful part of your day?',
  'What is a sound you loved hearing today?',
  'What did your body do well for you today?',
  'What is one thing that went better than expected?',
  'What is a place that makes you feel calm?',
  'Which song suits your mood today?',
  'What is something you are getting better at?',
  'What is a compliment you would like to give yourself?',
  'What made you feel at home today?',
  'What did you notice outside today?',
  'Who taught you something without knowing it?',
  'What is a challenge you handled well recently?',
  'What is a simple comfort you are thankful for?',
  'What is a memory that still makes you happy?',
  'What did you do today just for fun?',
  'What would you tell a friend who had your day?',
  'What is something beautiful you saw today?',
  'What is a habit that is helping you lately?',
  'Who is someone you are glad to know?',
  'What is one thing you can let go of tonight?',
  'What is something you are curious about right now?',
  'What gave you energy today?',
  'What kind thing did you do for someone today?',
  'What is a book, show or story you are enjoying?',
  'What is your favourite part of your home?',
  'What is a small win from this week?',
  'What made today different from yesterday?',
  'What would make tomorrow a good day?',
  'Which conversation today stayed with you?',
  'What is a skill you are grateful to have?',
  'What is the nicest message you received recently?',
  'What is a smell that brings back a happy memory?',
  'What is something you finished today?',
  'Who would you like to thank, and why?',
  'What is a mistake that taught you something useful?',
  'What is something that made you feel brave?',
  'What part of your routine do you enjoy most?',
  'What is a dream you would like to keep alive?',
  'What surprised you today?',
  'What is something you have that you once wished for?',
  'What helped you rest today?',
  'What made you feel understood today?',
  'What is a tiny luxury you enjoyed recently?',
  'What is the weather like inside you today?',
  'What is something you are proud of in someone else?',
  'What would you like to do more of next week?',
  'What is a lesson you would like to remember?',
  'What did you create, fix or tidy today?',
  'What is a view you love?',
  'Who believed in you when it mattered?',
  'What is one good thing about this season?',
  'What made you feel calm or safe today?',
  'If today had a title, what would it be?',
  'What is one thing you would like to say to yourself a year from now?',
  'What is a moment today when you felt like yourself?',
]

/** Whole days since 1970-01-01 for a 'YYYY-MM-DD' date. */
export function dayNumber(date: ISODate): number {
  const [y, m, d] = date.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)
}

/** Step through the list with a stride coprime to its length, so neighbouring days feel shuffled but every prompt comes round once per cycle. */
const STRIDE = 17

/** The prompt for a date. Pure and deterministic: the same date always gets the same prompt. */
export function promptFor(date: ISODate): string {
  const n = PROMPTS.length
  const i = (((dayNumber(date) * STRIDE) % n) + n) % n
  return PROMPTS[i]
}
