import { describe, expect, test } from 'bun:test'
import {
  clampSteps,
  formatBytes,
  normalizeSide,
  parseSeedInput,
  resolveDimensions,
} from './generation-params'

describe('normalizeSide', () => {
  test('向下取整到 16 的倍数', () => {
    expect(normalizeSide(1024)).toBe(1024)
    expect(normalizeSide(520)).toBe(512)
    expect(normalizeSide(15)).toBe(16)
  })
})

describe('resolveDimensions', () => {
  test('正方形预设', () => {
    expect(resolveDimensions(768)).toEqual({ width: 768, height: 768 })
  })
})

describe('clampSteps', () => {
  test('限制在 1–20', () => {
    expect(clampSteps(0)).toBe(1)
    expect(clampSteps(4)).toBe(4)
    expect(clampSteps(99)).toBe(20)
    expect(clampSteps(Number.NaN)).toBe(4)
  })
})

describe('parseSeedInput', () => {
  test('空字符串用随机', () => {
    const r = parseSeedInput('', () => 0.25)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.seed).toBe(Math.floor(0.25 * 2 ** 31))
  })

  test('合法整数', () => {
    expect(parseSeedInput('42')).toEqual({ ok: true, seed: 42 })
  })

  test('非法输入', () => {
    expect(parseSeedInput('abc').ok).toBe(false)
  })
})

describe('formatBytes', () => {
  test('人类可读', () => {
    expect(formatBytes(1536)).toContain('KB')
    expect(formatBytes(2 * 1024 ** 3)).toContain('GB')
  })
})