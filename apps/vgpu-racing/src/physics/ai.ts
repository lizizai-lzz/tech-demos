import { centerlineDirection, nearestOnCenterline } from './track'
import type { CarInput, CarState, RaceConfig } from './types'

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

/** 轻量启发式：沿中心线前瞻转向，弯中减速。 */
export function aiInput(
  car: CarState,
  config: RaceConfig,
  personality: number,
): CarInput {
  const nearest = nearestOnCenterline({ x: car.x, y: car.y }, config)
  const lookahead = 0.04 + personality * 0.02
  const targetAngle = centerlineDirection(
    nearest.progress + lookahead,
    config,
  )
  let steer = wrapAngle(targetAngle - car.angle)
  steer = Math.max(-1, Math.min(1, steer * 2.2))

  const curve = Math.abs(
    wrapAngle(
      centerlineDirection(nearest.progress + 0.03, config) -
        centerlineDirection(nearest.progress, config),
    ),
  )
  const throttleBase = 0.95 - personality * 0.08
  const throttle = Math.max(0.35, throttleBase - curve * 4.5)
  return { throttle, steer }
}