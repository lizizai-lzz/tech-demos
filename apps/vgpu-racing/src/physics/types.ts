export const FIXED_DT = 1 / 60
export const TOTAL_LAPS = 3

export type Vec2 = { readonly x: number; readonly y: number }

export type DriverKind = 'player' | 'ai'

export type CarInput = {
  throttle: number
  steer: number
}

export type CarState = {
  x: number
  y: number
  angle: number
  speed: number
  progress: number
  lap: number
  lastProgress: number
  finished: boolean
  bestLapMs: number | null
  currentLapStartTick: number
  lastLapMs: number | null
}

export type CarDef = {
  id: number
  kind: DriverKind
  label: string
  color: [number, number, number]
}

export type RaceSnapshot = {
  tick: number
  cars: CarState[]
  raceStarted: boolean
  raceFinished: boolean
}

export type RaceConfig = {
  centerline: Vec2[]
  trackWidth: number
  worldOffset: Vec2
}