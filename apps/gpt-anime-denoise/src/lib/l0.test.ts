import { describe, expect, test } from 'bun:test'
import { l0Smooth } from './l0'

describe('l0Smooth', () => {
  test('平坦色加细噪声后起伏降低', async () => {
    const w = 32
    const h = 32
    const input = new Float32Array(w * h * 3)
    let noiseEnergyBefore = 0
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ripple = 0.02 * Math.sin(x * 3.1) * Math.cos(y * 2.7)
        const base = 0.55
        for (let c = 0; c < 3; c++) {
          input[(y * w + x) * 3 + c] = base + ripple
        }
        if (x < 14) noiseEnergyBefore += ripple * ripple
      }
    }
    const out = await l0Smooth(input, w, h, 0.001)
    let noiseEnergyAfter = 0
    for (let y = 0; y < h; y++)
      for (let x = 0; x < 14; x++)
        for (let c = 0; c < 3; c++) {
          const v = out[(y * w + x) * 3 + c]
          noiseEnergyAfter += (v - 0.55) ** 2
        }
    expect(noiseEnergyAfter).toBeLessThan(noiseEnergyBefore * 0.35)
  })

  test('高对比竖直边缘梯度保留', async () => {
    const w = 48
    const h = 48
    const input = new Float32Array(w * h * 3)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const left = x < w / 2 ? 0.1 : 0.92
        const ripple = x < w / 2 ? 0.015 * ((x + y) % 2 ? 1 : -1) : 0
        for (let c = 0; c < 3; c++) input[(y * w + x) * 3 + c] = left + ripple
      }
    }
    const out = await l0Smooth(input, w, h, 0.001)
    const edgeX = Math.floor(w / 2)
    let maxGrad = 0
    for (let y = 1; y < h - 1; y++) {
      const l = out[(y * w + edgeX - 1) * 3]
      const r = out[(y * w + edgeX) * 3]
      maxGrad = Math.max(maxGrad, Math.abs(r - l))
    }
    expect(maxGrad).toBeGreaterThan(0.35)
  })
})