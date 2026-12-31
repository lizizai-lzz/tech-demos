import { describe, expect, test } from 'bun:test'
import {
  PRESETS,
  RECORDS,
  parsePresets,
  parseRecords,
  scaleForSpecimen,
  mainCutState,
  SPECIMEN_COUNT,
} from './sections-data'
import { clampOffset, offsetBounds, partIdFromPickBytes } from './sections-math'

describe('presets / records', () => {
  test('内置 JSON 解析为 10 个标本', () => {
    expect(SPECIMEN_COUNT).toBe(10)
    expect(PRESETS.length).toBe(10)
    expect(RECORDS.length).toBe(10)
    expect(parsePresets(PRESETS).length).toBe(10)
    expect(parseRecords(RECORDS)[0].parts[0][0]).toBe('Inner ring')
  })

  test('每个 preset 含尺度与相机参数', () => {
    for (let i = 0; i < SPECIMEN_COUNT; i++) {
      expect(PRESETS[i].length).toBeGreaterThanOrEqual(8)
      expect(scaleForSpecimen(i)).toBe(PRESETS[i][0])
      const cut = mainCutState(i)
      expect(cut.length).toBe(14)
    }
  })
})

describe('offset clamping', () => {
  test('偏移限制在 ±1.48×S', () => {
    const s = scaleForSpecimen(0)
    const { min, max } = offsetBounds(s)
    expect(clampOffset(min - 1, s)).toBe(min)
    expect(clampOffset(max + 5, s)).toBe(max)
    expect(clampOffset(4, s)).toBe(4)
  })
})

describe('part pick mapping', () => {
  test('R 通道为部件 ID', () => {
    expect(partIdFromPickBytes(0, 0, 0, 255)).toBe(0)
    expect(partIdFromPickBytes(3, 100, 50, 255)).toBe(3)
    expect(partIdFromPickBytes(5, 0, 0, 0)).toBe(0)
  })
})