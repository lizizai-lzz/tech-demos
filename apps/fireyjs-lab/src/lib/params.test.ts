import { describe, expect, test } from 'bun:test'
import {
  clamp,
  clampPlaybackSpeed,
  clampWindStrength,
  windVector,
} from './params'

describe('参数裁剪', () => {
  test('clamp 边界', () => {
    expect(clamp(5, 0, 3)).toBe(3)
    expect(clamp(-1, 0, 3)).toBe(0)
    expect(clamp(1.5, 0, 3)).toBe(1.5)
  })

  test('播放速度 0.25–2×', () => {
    expect(clampPlaybackSpeed(0.1)).toBe(0.25)
    expect(clampPlaybackSpeed(3)).toBe(2)
  })

  test('风力与风向', () => {
    expect(clampWindStrength(2)).toBe(1)
    const [wx, wz] = windVector(0.5, 0)
    expect(wx).toBeGreaterThan(0)
    expect(Math.abs(wz)).toBeLessThan(1e-6)
  })
})