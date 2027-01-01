/** 与上游 view.js 一致的剖切数学与拾取辅助 */

export const DEG = Math.PI / 180

export const PART_HEX_COLORS = [
  '#12191e',
  '#78bccc',
  '#dc8a59',
  '#e7c875',
  '#be79a5',
  '#4f88c8',
  '#92c389',
  '#b99eda',
  '#ed665d',
  '#ede9cf',
  '#67cfb0',
  '#99a4ba',
] as const

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function unitNormal(yawDeg: number, tiltDeg: number): [number, number, number] {
  const yaw = yawDeg * DEG
  const tilt = tiltDeg * DEG
  return [
    Math.sin(yaw) * Math.cos(tilt),
    Math.sin(tilt),
    Math.cos(yaw) * Math.cos(tilt),
  ]
}

/** 毫米级剖切偏移的可滑动范围（相对模型尺度 S） */
export function offsetBounds(scale: number): { min: number; max: number } {
  const limit = 1.48 * scale
  return { min: -limit, max: limit }
}

export function clampOffset(offsetMm: number, scale: number): number {
  const { min, max } = offsetBounds(scale)
  return clamp(offsetMm, min, max)
}

/** 拾取读回：R 通道为部件 ID（与上游一致） */
export function partIdFromPickBytes(r: number, _g: number, _b: number, a: number): number {
  if (!r || a === 0) return 0
  return r
}

export function focalFromPickGreen(g: number): number {
  return (g / 255 - 0.5) / 0.31
}

export function buildKeyColorRgb(): Float32Array {
  const rgb: number[] = []
  for (const hex of PART_HEX_COLORS) {
    for (const i of [1, 3, 5] as const) {
      rgb.push(parseInt(hex.slice(i, i + 2), 16) / 255)
    }
  }
  return new Float32Array(rgb)
}

export function specimenLabel(index: number): string {
  return String(index + 1).padStart(2, '0')
}