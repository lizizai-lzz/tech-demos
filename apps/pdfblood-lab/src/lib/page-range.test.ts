import { describe, expect, test } from 'bun:test'
import { expandPageRange, normalizePageRange } from './page-range'

describe('normalizePageRange', () => {
  test('single pages and ranges', () => {
    expect(normalizePageRange('1-3,5')).toBe('1-3,5')
    expect(normalizePageRange('2')).toBe('2')
  })

  test('rejects invalid', () => {
    expect(() => normalizePageRange('')).toThrow()
    expect(() => normalizePageRange('0')).toThrow()
  })
})

describe('expandPageRange', () => {
  test('respects max page', () => {
    expect(expandPageRange('1-5', 3)).toEqual([1, 2, 3])
  })
})