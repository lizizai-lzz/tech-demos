import { describe, expect, test } from 'bun:test'
import {
  createPhysics,
  DelayedFollower,
  SpringFollower,
  stepPhysics,
} from './physics'

describe('头发弹簧物理', () => {
  test('头部转动后头发位移滞后，静止后回到目标', () => {
    const spring = new SpringFollower(140, 16)
    spring.reset(0)
    const target = 25
    let sawLag = false
    for (let i = 0; i < 120; i++) {
      spring.update(target, 1 / 60)
      if (i > 0 && i < 40 && Math.abs(spring.position - target) > 2) {
        sawLag = true
      }
    }
    expect(sawLag).toBe(true)
    expect(Math.abs(spring.position - target)).toBeLessThan(0.5)
  })

  test('身体角度跟随头部但有延迟', () => {
    const physics = createPhysics()
    stepPhysics(physics, 0, 0)
    stepPhysics(physics, 20, 1 / 60)
    const bodyAfterOne = physics.body.current
    expect(bodyAfterOne).toBeGreaterThan(0)
    expect(bodyAfterOne).toBeLessThan(20 * 0.35)

    for (let i = 0; i < 200; i++) {
      stepPhysics(physics, 20, 1 / 60)
    }
    expect(Math.abs(physics.body.current - 20 * 0.35)).toBeLessThan(0.3)
  })
})

describe('DelayedFollower', () => {
  test('阶跃目标不会瞬时追上', () => {
    const d = new DelayedFollower(4)
    d.update(30, 1 / 60)
    expect(d.current).toBeLessThan(5)
  })
})