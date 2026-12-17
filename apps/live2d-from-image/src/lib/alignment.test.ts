import { describe, expect, test } from 'bun:test'
import {
  computeAlignmentOffsets,
  compositeSilhouetteIoU,
  type LayerFootprint,
} from './alignment'

const fixtureLayers: LayerFootprint[] = [
  { id: 'body', x: 110, y: 220, w: 140, h: 200, misalignX: 4, misalignY: -3 },
  { id: 'face', x: 125, y: 95, w: 110, h: 120, misalignX: -5, misalignY: 2 },
  { id: 'hairFront', x: 100, y: 55, w: 160, h: 95, misalignX: 3, misalignY: 4 },
  { id: 'hairBack', x: 90, y: 40, w: 180, h: 110, misalignX: -2, misalignY: -4 },
]

describe('图层对齐 IoU', () => {
  test('错位时 IoU 明显低于 1，施加计算偏移后回到 ≈1', () => {
    const misaligned = compositeSilhouetteIoU(fixtureLayers)
    expect(misaligned).toBeLessThan(0.98)

    const fixes = computeAlignmentOffsets(fixtureLayers)
    const aligned = compositeSilhouetteIoU(fixtureLayers, fixes)
    expect(aligned).toBeGreaterThan(0.995)
  })
})