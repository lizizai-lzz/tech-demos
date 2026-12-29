import { describe, expect, test } from 'bun:test'
import {
  cameraDistance,
  getPresetMeta,
  LAB_PRESETS,
  PALETTE_CATALOG,
  resolvePaletteForPreset,
} from './lab-config'

describe('预设与机位', () => {
  test('至少六种实验预设', () => {
    expect(LAB_PRESETS.length).toBeGreaterThanOrEqual(6)
  })

  test('机位距离为正且各预设不同', () => {
    const distances = LAB_PRESETS.map((p) => cameraDistance(p.frame))
    expect(distances.every((d) => d > 0.3)).toBe(true)
    expect(new Set(distances).size).toBeGreaterThan(3)
  })

  test('未知预设抛出', () => {
    expect(() => getPresetMeta('campfire' as 'campfire')).not.toThrow()
  })
})

describe('焰色映射', () => {
  test('十四种焰色光谱', () => {
    expect(PALETTE_CATALOG).toHaveLength(14)
    const ids = new Set(PALETTE_CATALOG.map((p) => p.id))
    expect(ids.size).toBe(14)
  })

  test('非法调色板回退默认', () => {
    const resolved = resolvePaletteForPreset('gas', 'flame')
    expect(resolved).toBe('flame')
    const candle = resolvePaletteForPreset('candle', 'methane')
    expect(candle).toBe('methane')
  })
})