import { describe, expect, it } from 'vitest'
import { FUTURE_SLACK_MS, MAX_FIELD_LENGTH, sanitizeRecord } from './records'

const NOW = Date.parse('2026-12-23T10:00:00Z')

const day = (extra: Record<string, unknown> = {}) => ({
  date: '2026-12-01',
  entry: 'hello',
  mood: 3,
  weather: '',
  place: '',
  grateful: ['a', '', ''],
  thankYou: '',
  prompt: '',
  answer: '',
  tags: ['Tea', 'tea'],
  updatedAt: '2026-12-01T10:00:00+05:30',
  deleted: false,
  ...extra,
})

describe('sanitizeRecord', () => {
  it('keeps a good record and tidies it like a local save', () => {
    const r = sanitizeRecord('day', day(), NOW) as unknown as Record<string, unknown>
    expect(r.entry).toBe('hello')
    expect(r.tags).toEqual(['tea'])
    expect(r.updatedAt).toBe('2026-12-01T10:00:00+05:30')
  })

  it('rejects records the pages could not show', () => {
    for (const bad of [
      null,
      'junk',
      [],
      day({ entry: { evil: true } }),
      day({ date: '2026-13-40' }),
      day({ mood: 9 }),
      day({ grateful: ['only one'] }),
      day({ updatedAt: 'yesterday' }),
      day({ deleted: 'no' }),
      day({ entry: 'x'.repeat(MAX_FIELD_LENGTH + 1) }),
    ]) {
      expect(sanitizeRecord('day', bad, NOW)).toBeNull()
    }
  })

  it('pulls a timestamp from a wrong clock back to now', () => {
    const r = sanitizeRecord('day', day({ updatedAt: '2099-01-01T00:00:00Z' }), NOW)
    expect(r?.updatedAt).toBe(new Date(NOW).toISOString())
    const soon = new Date(NOW + FUTURE_SLACK_MS / 2).toISOString()
    expect(sanitizeRecord('day', day({ updatedAt: soon }), NOW)?.updatedAt).toBe(soon)
  })

  it('keeps fields from newer app versions', () => {
    const r = sanitizeRecord('day', day({ stickers: ['🌱'] }), NOW) as unknown as Record<string, unknown>
    expect(r.stickers).toEqual(['🌱'])
  })

  it('checks vision items, letters and settings', () => {
    const vision = {
      id: 'v1',
      year: 2026,
      category: 'travel',
      text: 'Ella',
      photoId: null,
      order: 0,
      updatedAt: '2026-12-01T10:00:00Z',
      deleted: false,
    }
    expect(sanitizeRecord('vision', vision, NOW)).toMatchObject({ done: false })
    expect(sanitizeRecord('vision', { ...vision, category: 'rockets' }, NOW)).toBeNull()

    const letter = {
      id: 'l1',
      kind: 'future',
      title: 'To me',
      body: 'hi',
      writtenOn: '2026-12-01',
      opensOn: '2027-12-01',
      updatedAt: '2026-12-01T10:00:00Z',
      deleted: false,
    }
    expect(sanitizeRecord('letter', letter, NOW)).toMatchObject({ opensOn: '2027-12-01' })
    expect(sanitizeRecord('letter', { ...letter, opensOn: null }, NOW)).toBeNull()

    const settings = {
      id: 'me',
      ownerName: 'Asha',
      poyaReminders: true,
      updatedAt: '2026-12-01T10:00:00Z',
      deleted: false,
    }
    expect(sanitizeRecord('settings', settings, NOW)).toMatchObject({ ownerName: 'Asha' })
    expect(sanitizeRecord('settings', { ...settings, id: 'you' }, NOW)).toBeNull()
  })
})
