import { describe, expect, it } from 'vitest'
import { atRiskOfEviction } from './eviction'

const nav = (userAgent: string, platform = '', maxTouchPoints = 0) =>
  ({ userAgent, platform, maxTouchPoints }) as Navigator

describe('atRiskOfEviction', () => {
  it('is true for iPhone and iPad Safari outside the Home Screen', () => {
    expect(atRiskOfEviction(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), false)).toBe(true)
    expect(atRiskOfEviction(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 'MacIntel', 5), false)).toBe(true)
  })
  it('is false from the Home Screen and on other devices', () => {
    expect(atRiskOfEviction(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), true)).toBe(false)
    expect(atRiskOfEviction(nav('Mozilla/5.0 (Linux; Android 15)'), false)).toBe(false)
    expect(atRiskOfEviction(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 'MacIntel', 0), false)).toBe(false)
  })
})
