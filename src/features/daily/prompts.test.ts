import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/dates'
import { PROMPTS, promptFor } from './prompts'

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

describe('promptFor', () => {
  it('has at least 60 distinct, tidy prompts', () => {
    expect(PROMPTS.length).toBeGreaterThanOrEqual(60)
    expect(new Set(PROMPTS).size).toBe(PROMPTS.length)
    for (const p of PROMPTS) {
      expect(p).toBe(p.trim())
      expect(p.length).toBeLessThan(80)
    }
  })

  it('is deterministic', () => {
    expect(promptFor('2026-12-18')).toBe(promptFor('2026-12-18'))
    expect(PROMPTS).toContain(promptFor('2026-12-18'))
  })

  it('gives neighbouring days different prompts and covers the whole list in one cycle', () => {
    expect(gcd(17, PROMPTS.length)).toBe(1)
    const seen = new Set<string>()
    let d = '2026-01-01'
    for (let i = 0; i < PROMPTS.length; i++) {
      seen.add(promptFor(d))
      expect(promptFor(d)).not.toBe(promptFor(addDays(d, 1)))
      d = addDays(d, 1)
    }
    expect(seen.size).toBe(PROMPTS.length)
  })

  it('works for dates before 1970', () => {
    expect(PROMPTS).toContain(promptFor('1965-03-04'))
  })
})
