import { describe, expect, it } from 'bun:test'
import { icons as lucideIcons } from '@iconify-json/lucide'
import {
  createIndex,
  deserializeIndex,
  match,
  serializeIndex,
} from '../vendor/sketch-svg-match/index.ts'
import { TEST_CIRCLE_STROKE, TEST_PLUS_STROKES } from './lib/sample-strokes'

function topIds(strokes: typeof TEST_PLUS_STROKES, index: ReturnType<typeof deserializeIndex>) {
  return match(index, strokes, { limit: 10 }).map(m => m.id)
}

function matchesSemantic(ids: string[], pattern: RegExp) {
  return ids.some(id => pattern.test(id))
}

describe('sketch-svg-match vendored 库', () => {
  it('能从 lucide 建索引，加号/圆笔迹在前 10 名包含语义相关图标', () => {
    const index = createIndex(lucideIcons, {
      algorithm: 'hybrid',
      includePrefix: true,
    })

    const plusTop = topIds(TEST_PLUS_STROKES, index)
    expect(matchesSemantic(plusTop, /plus/i)).toBe(true)

    const circleTop = topIds(TEST_CIRCLE_STROKE, index)
    expect(matchesSemantic(circleTop, /circle/i)).toBe(true)
  })

  it('serializeIndex → deserializeIndex 往返后查询结果一致', () => {
    const index = createIndex(lucideIcons, {
      algorithm: 'hybrid',
      includePrefix: true,
    })
    const restored = deserializeIndex(serializeIndex(index))

    const strokes = TEST_PLUS_STROKES
    const before = match(index, strokes, { limit: 8 })
    const after = match(restored, strokes, { limit: 8 })

    expect(after.map(m => m.id)).toEqual(before.map(m => m.id))
    for (let i = 0; i < before.length; i++) {
      expect(after[i].score).toBeCloseTo(before[i].score, 5)
    }
  })
})