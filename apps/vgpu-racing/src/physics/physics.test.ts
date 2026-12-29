import { describe, expect, test } from 'bun:test'
import { createDefaultTrack, getTrackBounds, isOnTrack } from './track'
import { runSimulation, createRaceWorld, simulateStep } from './simulate'
import type { CarInput } from './types'

describe('物理可复现', () => {
  test('相同输入序列得到相同终点状态', () => {
    const inputs: CarInput[] = Array.from({ length: 600 }, (_, i) => ({
      throttle: i < 400 ? 1 : 0.3,
      steer: Math.sin(i * 0.05) * 0.35,
    }))
    const config = createDefaultTrack()
    const a = runSimulation(600, inputs, config)
    const b = runSimulation(600, inputs, config)
    const ca = a.cars[0]!
    const cb = b.cars[0]!
    expect(ca.x).toBeCloseTo(cb.x, 6)
    expect(ca.y).toBeCloseTo(cb.y, 6)
    expect(ca.speed).toBeCloseTo(cb.speed, 6)
    expect(ca.progress).toBeCloseTo(cb.progress, 6)
  })
})

describe('内置车手边界', () => {
  test('AI 在固定步进后仍在赛道包围盒内', () => {
    const config = createDefaultTrack()
    const bounds = getTrackBounds(config)
    const world = createRaceWorld(config)
    for (let i = 0; i < 60 * 120; i++) {
      world.inputs[0] = { throttle: 0.8, steer: 0 }
      simulateStep(world)
    }
    for (let i = 1; i < world.cars.length; i++) {
      const car = world.cars[i]!
      expect(car.x).toBeGreaterThanOrEqual(bounds.minX - 5)
      expect(car.x).toBeLessThanOrEqual(bounds.maxX + 5)
      expect(car.y).toBeGreaterThanOrEqual(bounds.minY - 5)
      expect(car.y).toBeLessThanOrEqual(bounds.maxY + 5)
      expect(isOnTrack({ x: car.x, y: car.y }, config) || car.speed < 40).toBe(
        true,
      )
      expect(car.speed).toBeGreaterThan(5)
    }
  })
})