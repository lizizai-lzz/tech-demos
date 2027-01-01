import { describe, expect, test } from 'bun:test'
import {
  FLOATS_PER_PAGE,
  MATRIX_STRIDE,
  initParticleState,
  isValidMatrix,
  positionWithinBounds,
  stepSimulation,
} from './simulationCore'

const BOUNDS = {
  minX: -9,
  maxX: 9,
  minY: 0.4,
  maxY: 9.5,
  minZ: -7,
  maxZ: 7,
}

describe('simulationCore', () => {
  test('确定性步进：相同种子下连续两步状态可复现', () => {
    const count = 32
    const a = new Float32Array(count * FLOATS_PER_PAGE)
    const b = new Float32Array(count * FLOATS_PER_PAGE)
    const m1 = new Float32Array(count * MATRIX_STRIDE)
    const m2 = new Float32Array(count * MATRIX_STRIDE)
    initParticleState(a, count, BOUNDS, 99)
    initParticleState(b, count, BOUNDS, 99)
    const params = {
      time: 0.5,
      dt: 1 / 60,
      windVortex: 0.6,
      turbulence: 0.4,
      bounds: BOUNDS,
      pageCount: count,
    }
    stepSimulation(a, m1, params)
    stepSimulation(b, m2, params)
    expect(Array.from(a)).toEqual(Array.from(b))
    expect(isValidMatrix(m1, 0)).toBe(true)
  })

  test('边界约束：粒子位置保持在模拟包围盒内', () => {
    const count = 64
    const state = new Float32Array(count * FLOATS_PER_PAGE)
    const matrices = new Float32Array(count * MATRIX_STRIDE)
    initParticleState(state, count, BOUNDS, 7)
    for (let f = 0; f < 120; f++) {
      stepSimulation(state, matrices, {
        time: f / 60,
        dt: 1 / 60,
        windVortex: 1,
        turbulence: 1,
        bounds: BOUNDS,
        pageCount: count,
      })
    }
    for (let i = 0; i < count; i++) {
      expect(positionWithinBounds(state, i, BOUNDS)).toBe(true)
      expect(isValidMatrix(matrices, i)).toBe(true)
    }
  })
})