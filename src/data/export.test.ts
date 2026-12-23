import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { exportAll, exportMarkdown } from './export'
import { dayRepo, letterRepo, settingsRepo, visionRepo } from './repositories'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

async function seed() {
  await settingsRepo.update({ ownerName: 'Ama' })
  await dayRepo.update('2026-12-18', {
    entry: 'Rain all morning.',
    mood: 4,
    grateful: ['tea', 'Amma', ''],
    thankYou: 'the bus driver',
    prompt: 'What made you smile?',
    answer: 'A cat.',
    tags: ['Rain'],
  })
  await dayRepo.update('2026-12-17', { entry: 'Gone' })
  await dayRepo.remove('2026-12-17')
  await visionRepo.save({ year: 2027, category: 'travel', text: 'See Ella', photoId: null })
  await letterRepo.save({
    kind: 'future',
    title: 'To me, next year',
    body: 'TOP SECRET BODY',
    writtenOn: '2026-12-18',
    opensOn: '2027-12-18',
  })
  await letterRepo.save({
    kind: 'future',
    title: 'Already open',
    body: 'You can read this now',
    writtenOn: '2025-12-18',
    opensOn: '2026-12-01',
  })
}

describe('exportAll', () => {
  it('returns not-deleted records', async () => {
    await seed()
    const data = await exportAll()
    expect(data.version).toBe(1)
    expect(data.days.map((d) => d.date)).toEqual(['2026-12-18'])
    expect(data.vision).toHaveLength(1)
    expect(data.letters).toHaveLength(2)
    expect(data.settings.ownerName).toBe('Ama')
  })
})

describe('exportMarkdown', () => {
  it('writes days, vision and letters; sealed letters show only their open date', async () => {
    await seed()
    const md = await exportMarkdown({ today: '2026-12-18' })
    expect(md).toContain('# Hello, Me — Ama')
    expect(md).toContain('### Friday, 18 December 2026')
    expect(md).toContain('Rain all morning.')
    expect(md).toContain('**Grateful for**\n\n1. tea\n2. Amma')
    expect(md).toContain('**Someone to thank:** the bus driver')
    expect(md).toContain('**What made you smile?**\n\nA cat.')
    expect(md).toContain('Tags: #rain')
    expect(md).not.toContain('Gone')
    expect(md).toContain('## Vision board\n\n### 2027\n\n- [ ] **Travel:** See Ella')
    expect(md).toContain('### To me, next year')
    expect(md).toContain('Sealed until 18 December 2027.')
    expect(md).not.toContain('TOP SECRET BODY')
    expect(md).toContain('You can read this now')
    expect(md.indexOf('## Diary')).toBeLessThan(md.indexOf('## Vision board'))
    expect(md.indexOf('## Vision board')).toBeLessThan(md.indexOf('## Letters'))
  })

  it('opens the letter once its date arrives', async () => {
    await seed()
    const md = await exportMarkdown({ today: '2027-12-18' })
    expect(md).toContain('TOP SECRET BODY')
    expect(md).not.toContain('Sealed until')
  })
})
