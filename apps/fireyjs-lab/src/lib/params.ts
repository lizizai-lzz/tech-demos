/** 将数值限制在闭区间内 */
export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

export const SPEED_MIN = 0.25
export const SPEED_MAX = 2

export function clampPlaybackSpeed(speed: number): number {
  return clamp(speed, SPEED_MIN, SPEED_MAX)
}

export const WIND_STRENGTH_MAX = 1

export function clampWindStrength(strength: number): number {
  return clamp(strength, 0, WIND_STRENGTH_MAX)
}

/** 风力强度 + 风向（度，0° 为 +X）→ FireyJS wind 速度对 */
export function windVector(strength: number, directionDeg: number): [number, number] {
  const s = clampWindStrength(strength)
  const rad = (directionDeg * Math.PI) / 180
  return [Math.cos(rad) * s * 2.4, Math.sin(rad) * s * 2.4]
}

export type QualityId = 'preview' | 'balanced' | 'high'

export const QUALITY_OPTIONS: { id: QualityId; label: string }[] = [
  { id: 'preview', label: '预览' },
  { id: 'balanced', label: '均衡' },
  { id: 'high', label: '高画质' },
]