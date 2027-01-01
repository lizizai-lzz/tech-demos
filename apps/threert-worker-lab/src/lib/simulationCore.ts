/** 每个书页粒子占用的标量数量 */
export const FLOATS_PER_PAGE = 10
/** 每个实例 4×4 列主序矩阵 */
export const MATRIX_STRIDE = 16

export const PAGE_COUNT_OPTIONS = [1200, 4800, 9600] as const
export type PageCountOption = (typeof PAGE_COUNT_OPTIONS)[number]

export interface SimBounds {
  minX: number
  maxX: number
  minY: number
  maxY: number
  minZ: number
  maxZ: number
}

export interface SimulationParams {
  /** 全局时间（秒） */
  time: number
  /** 固定时间步（秒） */
  dt: number
  /** 涡旋风力 0–1 */
  windVortex: number
  /** 湍流强度 0–1 */
  turbulence: number
  bounds: SimBounds
  pageCount: number
}

export function stateByteLength(pageCount: number): number {
  return pageCount * FLOATS_PER_PAGE * 4
}

export function matricesByteLength(pageCount: number): number {
  return pageCount * MATRIX_STRIDE * 4
}

/** 确定性伪随机（0–1） */
export function hash01(seed: number): number {
  let x = seed | 0
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  x ^= x >>> 16
  return (x >>> 0) / 0xffffffff
}

export function initParticleState(
  out: Float32Array,
  pageCount: number,
  bounds: SimBounds,
  seed = 42,
): void {
  const cx = (bounds.minX + bounds.maxX) * 0.5
  const cz = (bounds.minZ + bounds.maxZ) * 0.5
  const sx = bounds.maxX - bounds.minX
  const sy = bounds.maxY - bounds.minY
  const sz = bounds.maxZ - bounds.minZ

  for (let i = 0; i < pageCount; i++) {
    const base = i * FLOATS_PER_PAGE
    const r1 = hash01(seed + i * 17)
    const r2 = hash01(seed + i * 31 + 7)
    const r3 = hash01(seed + i * 53 + 13)
    const r4 = hash01(seed + i * 71 + 3)
    const r5 = hash01(seed + i * 97 + 11)

    const angle = r1 * Math.PI * 2
    const radius = (0.15 + r2 * 0.85) * Math.min(sx, sz) * 0.45
    out[base] = cx + Math.cos(angle) * radius
    out[base + 1] = bounds.minY + 0.2 + r3 * sy * 0.75
    out[base + 2] = cz + Math.sin(angle) * radius

    out[base + 3] = (r4 - 0.5) * 2.2
    out[base + 4] = (r5 - 0.3) * 1.5
    out[base + 5] = (hash01(seed + i) - 0.5) * 2.2

    out[base + 6] = r2 * Math.PI * 2
    out[base + 7] = (r3 - 0.5) * 4
    out[base + 8] = r4 * Math.PI * 2
    out[base + 9] = r1
  }
}

function composePageMatrix(
  x: number,
  y: number,
  z: number,
  rotY: number,
  flutter: number,
  out: Float32Array,
  offset: number,
): void {
  const c = Math.cos(rotY)
  const s = Math.sin(rotY)
  const tilt = Math.sin(flutter) * 0.35
  const sx = 0.14
  const sy = 0.2
  const sz = 0.003 + Math.abs(Math.sin(flutter * 2)) * 0.002

  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)

  // 列主序：R_y * R_x * S
  out[offset + 0] = c * sx
  out[offset + 1] = s * st * sx
  out[offset + 2] = s * ct * sx
  out[offset + 3] = 0

  out[offset + 4] = 0
  out[offset + 5] = ct * sy
  out[offset + 6] = -st * sy
  out[offset + 7] = 0

  out[offset + 8] = -s * sz
  out[offset + 9] = c * st * sz
  out[offset + 10] = c * ct * sz
  out[offset + 11] = 0

  out[offset + 12] = x
  out[offset + 13] = y
  out[offset + 14] = z
  out[offset + 15] = 1
}

function curlTurbulence(
  x: number,
  y: number,
  z: number,
  t: number,
  strength: number,
): [number, number, number] {
  const n1 = Math.sin(x * 0.7 + t * 1.3) * Math.cos(z * 0.5 + t * 0.9)
  const n2 = Math.sin(y * 0.9 + t * 1.1) * Math.cos(x * 0.6 + t * 0.7)
  const n3 = Math.sin(z * 0.8 + t * 1.5) * Math.cos(y * 0.4 + t * 1.2)
  return [n1 * strength, n2 * strength * 0.85, n3 * strength]
}

function vortexForce(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  strength: number,
): [number, number, number] {
  const dx = px - cx
  const dy = py - cy
  const dz = pz - cz
  const horiz = Math.hypot(dx, dz) + 1e-4
  const tangX = -dz / horiz
  const tangZ = dx / horiz
  const lift = Math.sin(horiz * 0.35) * 0.4
  const pull = -0.15 * (horiz / 12)
  return [
    (tangX * strength * 4 + dx * pull) / horiz,
    lift * strength * 2 + dy * -0.02,
    (tangZ * strength * 4 + dz * pull) / horiz,
  ]
}

function clampReflect(
  pos: number,
  vel: number,
  min: number,
  max: number,
  damping: number,
): [number, number] {
  if (pos < min) {
    return [min + 1e-4, Math.abs(vel) * damping]
  }
  if (pos > max) {
    return [max - 1e-4, -Math.abs(vel) * damping]
  }
  return [pos, vel]
}

/**
 * 单步空气动力学模拟：写入紧凑 Float32Array 矩阵缓冲。
 * @returns 本步写入的实例数量
 */
export function stepSimulation(
  state: Float32Array,
  matrices: Float32Array,
  params: SimulationParams,
): number {
  const { pageCount, dt, time, windVortex, turbulence, bounds } = params
  const cx = (bounds.minX + bounds.maxX) * 0.5
  const cy = (bounds.minY + bounds.maxY) * 0.5
  const cz = (bounds.minZ + bounds.maxZ) * 0.5
  const vortex = windVortex * 2.8
  const turb = turbulence * 3.2
  const gravity = -5.5
  const drag = 0.985

  const count = Math.min(pageCount, Math.floor(state.length / FLOATS_PER_PAGE))

  for (let i = 0; i < count; i++) {
    const base = i * FLOATS_PER_PAGE
    let px = state[base]
    let py = state[base + 1]
    let pz = state[base + 2]
    let vx = state[base + 3]
    let vy = state[base + 4]
    let vz = state[base + 5]
    let rotY = state[base + 6]
    let rotVel = state[base + 7]
    let flutter = state[base + 8] + dt * (1.2 + state[base + 9] * 2)

    const [fx, fy, fz] = vortexForce(px, py, pz, cx, cy, cz, vortex)
    const [tx, ty, tz] = curlTurbulence(px, py, pz, time + i * 0.017, turb)

    vx += (fx + tx) * dt
    vy += (fy + ty + gravity) * dt
    vz += (fz + tz) * dt

    vx *= drag
    vy *= drag
    vz *= drag

    px += vx * dt
    py += vy * dt
    pz += vz * dt

    ;[px, vx] = clampReflect(px, vx, bounds.minX, bounds.maxX, 0.55)
    ;[py, vy] = clampReflect(py, vy, bounds.minY, bounds.maxY, 0.45)
    ;[pz, vz] = clampReflect(pz, vz, bounds.minZ, bounds.maxZ, 0.55)

    rotVel += (vx - vz) * 0.15 * dt + Math.sin(flutter) * 0.8 * dt
    rotVel *= 0.992
    rotY += rotVel * dt

    state[base] = px
    state[base + 1] = py
    state[base + 2] = pz
    state[base + 3] = vx
    state[base + 4] = vy
    state[base + 5] = vz
    state[base + 6] = rotY
    state[base + 7] = rotVel
    state[base + 8] = flutter

    composePageMatrix(px, py, pz, rotY, flutter, matrices, i * MATRIX_STRIDE)
  }

  return count
}

export function isValidMatrix(m: Float32Array, index: number): boolean {
  const o = index * MATRIX_STRIDE
  if (o + 15 >= m.length) return false
  const w = m[o + 15]
  if (!Number.isFinite(w) || Math.abs(w - 1) > 1e-3) return false
  for (let k = 0; k < 16; k++) {
    if (!Number.isFinite(m[o + k])) return false
  }
  return true
}

export function positionWithinBounds(
  state: Float32Array,
  pageIndex: number,
  bounds: SimBounds,
): boolean {
  const base = pageIndex * FLOATS_PER_PAGE
  const x = state[base]
  const y = state[base + 1]
  const z = state[base + 2]
  return (
    x >= bounds.minX &&
    x <= bounds.maxX &&
    y >= bounds.minY &&
    y <= bounds.maxY &&
    z >= bounds.minZ &&
    z <= bounds.maxZ
  )
}