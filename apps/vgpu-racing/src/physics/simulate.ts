import { aiInput } from './ai'
import { createDefaultTrack, nearestOnCenterline, sampleCenterline } from './track'
import type {
  CarDef,
  CarInput,
  CarState,
  RaceConfig,
  RaceSnapshot,
  Vec2,
} from './types'
import { FIXED_DT, TOTAL_LAPS } from './types'

const MAX_SPEED = 240
const ACCEL = 420
const BRAKE = 520
const FRICTION = 0.92
const TURN_RATE = 2.8
export const CAR_LEN = 22
export const CAR_W = 12

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

export function createCarState(spawn: Vec2, angle: number): CarState {
  return {
    x: spawn.x,
    y: spawn.y,
    angle,
    speed: 0,
    progress: 0,
    lap: 0,
    lastProgress: 0,
    finished: false,
    bestLapMs: null,
    currentLapStartTick: 0,
    lastLapMs: null,
  }
}

export function defaultCarDefs(): CarDef[] {
  return [
    { id: 0, kind: 'player', label: '玩家', color: [0.2, 0.55, 1] },
    { id: 1, kind: 'ai', label: 'AI·烈风', color: [1, 0.35, 0.25] },
    { id: 2, kind: 'ai', label: 'AI·缓流', color: [0.35, 0.9, 0.45] },
  ]
}

export type RaceWorld = {
  config: RaceConfig
  defs: CarDef[]
  cars: CarState[]
  tick: number
  raceStarted: boolean
  raceFinished: boolean
  inputs: CarInput[]
}

export function createRaceWorld(config: RaceConfig = createDefaultTrack()): RaceWorld {
  const defs = defaultCarDefs()
  const start = sampleCenterline(0, config)
  const angle = Math.atan2(
    sampleCenterline(0.01, config).y - start.y,
    sampleCenterline(0.01, config).x - start.x,
  )
  const cars = defs.map((_def, i) => {
    const offset = (i - 1) * 28
    const ox = Math.cos(angle + Math.PI / 2) * offset
    const oy = Math.sin(angle + Math.PI / 2) * offset
    return createCarState({ x: start.x + ox, y: start.y + oy }, angle)
  })
  return {
    config,
    defs,
    cars,
    tick: 0,
    raceStarted: false,
    raceFinished: false,
    inputs: defs.map(() => ({ throttle: 0, steer: 0 })),
  }
}

export function resetRace(world: RaceWorld): void {
  const fresh = createRaceWorld(world.config)
  world.cars = fresh.cars
  world.tick = 0
  world.raceStarted = false
  world.raceFinished = false
  world.inputs = fresh.inputs
}

function stepCar(
  car: CarState,
  input: CarInput,
  config: RaceConfig,
  dt: number,
): void {
  if (car.finished) return

  const throttle = Math.max(0, Math.min(1, input.throttle))
  const steer = Math.max(-1, Math.min(1, input.steer))

  if (throttle > 0.05) {
    car.speed += ACCEL * throttle * dt
  } else {
    car.speed -= BRAKE * (1 - throttle) * dt * 0.35
  }
  car.speed *= FRICTION
  car.speed = Math.max(0, Math.min(MAX_SPEED, car.speed))

  const turn = steer * TURN_RATE * dt * (0.35 + car.speed / MAX_SPEED)
  car.angle = wrapAngle(car.angle + turn)

  car.x += Math.cos(car.angle) * car.speed * dt
  car.y += Math.sin(car.angle) * car.speed * dt

  const nearest = nearestOnCenterline({ x: car.x, y: car.y }, config)
  car.progress = nearest.progress

  const half = config.trackWidth * 0.5
  if (nearest.distance > half) {
    const push = nearest.distance - half + 2
    const norm = nearest.lateral >= 0 ? 1 : -1
    const idx = Math.floor(nearest.progress * config.centerline.length)
    const a = config.centerline[idx % config.centerline.length]!
    const b = config.centerline[(idx + 1) % config.centerline.length]!
    const tx = b.x - a.x
    const ty = b.y - a.y
    const len = Math.hypot(tx, ty) || 1
    const nx = (-ty / len) * norm
    const ny = (tx / len) * norm
    car.x -= nx * push
    car.y -= ny * push
    car.speed *= 0.82
  }
}

function updateLap(car: CarState, tick: number): void {
  const crossed =
    car.lastProgress > 0.55 && car.progress < 0.25 && car.speed > 30
  if (crossed && tick > car.currentLapStartTick + 120) {
    const lapMs = ((tick - car.currentLapStartTick) / 60) * 1000
    car.lastLapMs = lapMs
    if (car.bestLapMs === null || lapMs < car.bestLapMs) {
      car.bestLapMs = lapMs
    }
    car.lap += 1
    car.currentLapStartTick = tick
    if (car.lap >= TOTAL_LAPS) {
      car.finished = true
    }
  }
  car.lastProgress = car.progress
}

export function simulateStep(world: RaceWorld): void {
  if (world.raceFinished) return

  if (!world.raceStarted) {
    world.raceStarted = true
    for (const c of world.cars) {
      c.currentLapStartTick = world.tick
      c.lastProgress = c.progress
    }
  }

  for (let i = 0; i < world.defs.length; i++) {
    const def = world.defs[i]!
    let input = world.inputs[i]!
    if (def.kind === 'ai') {
      input = aiInput(world.cars[i]!, world.config, def.id === 1 ? 0.2 : 0.55)
    }
    stepCar(world.cars[i]!, input, world.config, FIXED_DT)
    updateLap(world.cars[i]!, world.tick)
  }

  world.tick += 1
  const player = world.cars[0]!
  if (player.finished) {
    world.raceFinished = true
  }
}

export function runSimulation(
  steps: number,
  playerInputs: CarInput[],
  config: RaceConfig = createDefaultTrack(),
): RaceSnapshot {
  const world = createRaceWorld(config)
  for (let s = 0; s < steps; s++) {
    const input = playerInputs[s % playerInputs.length] ?? {
      throttle: 0,
      steer: 0,
    }
    world.inputs[0] = input
    simulateStep(world)
  }
  return snapshot(world)
}

export function snapshot(world: RaceWorld): RaceSnapshot {
  return {
    tick: world.tick,
    cars: world.cars.map((c) => ({ ...c })),
    raceStarted: world.raceStarted,
    raceFinished: world.raceFinished,
  }
}