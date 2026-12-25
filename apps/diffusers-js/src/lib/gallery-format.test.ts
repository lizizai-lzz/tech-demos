import { describe, expect, test } from 'bun:test'
import { formatGallerySummary } from './gallery-format'

describe('formatGallerySummary', () => {
  test('文生图摘要', () => {
    const s = formatGallerySummary({
      modelId: 'prism-ml/bonsai-image-ternary-4B-mlx-2bit',
      width: 512,
      height: 512,
      steps: 4,
      seed: 7,
      durationMs: 12500,
    })
    expect(s).toContain('bonsai-image-ternary-4B-mlx-2bit')
    expect(s).toContain('512×512')
    expect(s).toContain('4 步')
    expect(s).toContain('seed 7')
    expect(s).toContain('12.5 s')
  })

  test('超分摘要', () => {
    const s = formatGallerySummary({
      modelId: 'kandinskylab/Kandinsky-ImageSR-2.0-GGUF',
      width: 1024,
      height: 1024,
      seed: 0,
      durationMs: 800,
      upscaleFactor: 2,
    })
    expect(s).toContain('2× 超分')
  })
})