import type { RaceConfig, Vec2 } from './types'

/** 原创简约赛道：椭圆底形 + 内侧 S 弯，不拷贝官方素材。 */
export function createDefaultTrack(): RaceConfig {
  const segments = 64
  const points: Vec2[] = []
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2
    const rx = 260
    const ry = 170
    let x = Math.cos(t) * rx
    let y = Math.sin(t) * ry
    x += Math.sin(t * 2.2) * 55
    y += Math.cos(t * 1.7) * 35
    points.push({ x, y })
  }
  return {
    centerline: points,
    trackWidth: 52,
    worldOffset: { x: 400, y: 320 },
  }
}

export function toWorld(p: Vec2, config: RaceConfig): Vec2 {
  return {
    x: p.x + config.worldOffset.x,
    y: p.y + config.worldOffset.y,
  }
}

export function fromWorld(p: Vec2, config: RaceConfig): Vec2 {
  return {
    x: p.x - config.worldOffset.x,
    y: p.y - config.worldOffset.y,
  }
}

export function getTrackBounds(config: RaceConfig): {
  minX: number
  maxX: number
  minY: number
  maxY: number
} {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  const half = config.trackWidth * 0.55
  for (const pt of config.centerline) {
    const w = toWorld(pt, config)
    minX = Math.min(minX, w.x - half)
    maxX = Math.max(maxX, w.x + half)
    minY = Math.min(minY, w.y - half)
    maxY = Math.max(maxY, w.y + half)
  }
  return { minX, maxX, minY, maxY }
}

function distSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return dx * dx + dy * dy
}

/** 到中心线的最近距离及沿赛道进度 [0,1)。 */
export function nearestOnCenterline(
  world: Vec2,
  config: RaceConfig,
): { distance: number; progress: number; lateral: number } {
  const local = fromWorld(world, config)
  const line = config.centerline
  let bestDistSq = Infinity
  let bestProgress = 0
  let signedLateral = 0
  const n = line.length
  let accLen = 0
  const segLengths: number[] = []
  for (let i = 0; i < n; i++) {
    const a = line[i]!
    const b = line[(i + 1) % n]!
    segLengths.push(Math.hypot(b.x - a.x, b.y - a.y))
  }
  const totalLen = segLengths.reduce((s, v) => s + v, 0)

  for (let i = 0; i < n; i++) {
    const a = line[i]!
    const b = line[(i + 1) % n]!
    const abx = b.x - a.x
    const aby = b.y - a.y
    const lenSq = abx * abx + aby * aby
    let t = 0
    if (lenSq > 1e-6) {
      t = Math.max(
        0,
        Math.min(1, ((local.x - a.x) * abx + (local.y - a.y) * aby) / lenSq),
      )
    }
    const px = a.x + abx * t
    const py = a.y + aby * t
    const dSq = distSq(local, { x: px, y: py })
    if (dSq < bestDistSq) {
      bestDistSq = dSq
      const segLen = segLengths[i]!
      const along = accLen + segLen * t
      bestProgress = along / totalLen
      const nx = -aby
      const ny = abx
      const nl = Math.hypot(nx, ny) || 1
      signedLateral =
        ((local.x - px) * nx) / nl + ((local.y - py) * ny) / nl
    }
    accLen += segLengths[i]!
  }
  return {
    distance: Math.sqrt(bestDistSq),
    progress: bestProgress % 1,
    lateral: signedLateral,
  }
}

export function isOnTrack(world: Vec2, config: RaceConfig): boolean {
  const { distance } = nearestOnCenterline(world, config)
  return distance <= config.trackWidth * 0.5
}

export function sampleCenterline(progress: number, config: RaceConfig): Vec2 {
  const line = config.centerline
  const n = line.length
  const segLengths = line.map((a, i) => {
    const b = line[(i + 1) % n]!
    return Math.hypot(b.x - a.x, b.y - a.y)
  })
  const total = segLengths.reduce((s, v) => s + v, 0)
  let target = ((progress % 1) + 1) % 1
  target *= total
  let acc = 0
  for (let i = 0; i < n; i++) {
    const len = segLengths[i]!
    if (acc + len >= target) {
      const t = (target - acc) / len
      const a = line[i]!
      const b = line[(i + 1) % n]!
      const local = {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      }
      return toWorld(local, config)
    }
    acc += len
  }
  return toWorld(line[0]!, config)
}

export function centerlineDirection(progress: number, config: RaceConfig): number {
  const eps = 0.002
  const a = sampleCenterline(progress, config)
  const b = sampleCenterline(progress + eps, config)
  return Math.atan2(b.y - a.y, b.x - a.x)
}