import { describe, expect, it } from 'vitest'
import { goodThingFor, HARD_DAY_PROMPTS, hardPromptFor, isHardDay } from './hardDay'

describe('hard days', () => {
  it('is only the lowest mood', () => {
    expect(isHardDay(1)).toBe(true)
    for (const m of [2, 3, 4, 5, null] as const) expect(isHardDay(m)).toBe(false)
  })

  it('gives the same gentle prompt all day, from the gentle list', () => {
    expect(hardPromptFor('2027-03-14')).toBe(hardPromptFor('2027-03-14'))
    expect(HARD_DAY_PROMPTS).toContain(hardPromptFor('2027-03-14'))
  })

  it('picks one of their good things, steadily, or none', () => {
    const items = ['a', 'b', 'c']
    expect(goodThingFor(items, '2027-03-14')).toBe(goodThingFor(items, '2027-03-14'))
    expect(items).toContain(goodThingFor(items, '2027-03-14'))
    expect(goodThingFor([], '2027-03-14')).toBeNull()
    expect(goodThingFor(undefined, '2027-03-14')).toBeNull()
  })
})
