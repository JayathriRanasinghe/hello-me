import { describe, expect, it } from 'vitest'
import { addTag, normaliseTag, removeTag } from './tags'

describe('tags', () => {
  it('normalises', () => {
    expect(normaliseTag('  #rainy   day, ')).toBe('rainy day')
    expect(normaliseTag('x'.repeat(50))).toHaveLength(32)
  })
  it('adds without duplicates and removes', () => {
    expect(addTag(['Home'], 'home')).toEqual(['Home'])
    expect(addTag(['home'], ' ')).toEqual(['home'])
    expect(addTag(['home'], 'rain')).toEqual(['home', 'rain'])
    expect(removeTag(['home', 'rain'], 'home')).toEqual(['rain'])
  })
})
