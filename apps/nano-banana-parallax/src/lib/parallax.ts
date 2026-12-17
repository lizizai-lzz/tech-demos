export type LayerId = "scene" | "mid" | "near"

export interface SpeedMultipliers {
  scene: number
  mid: number
  near: number
}

export const DEFAULT_SPEEDS: SpeedMultipliers = {
  scene: 1,
  mid: 1.75,
  near: 2.5,
}

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export function scrollProgress(
  scrollY: number,
  scrollHeight: number,
  viewportHeight: number,
): number {
  const max = scrollHeight - viewportHeight
  if (max <= 0) return 0
  return clamp01(scrollY / max)
}

export function progressToScrollY(
  p: number,
  scrollHeight: number,
  viewportHeight: number,
): number {
  const max = scrollHeight - viewportHeight
  return clamp01(p) * Math.max(0, max)
}

/** 各层垂直位移（%），为 p 的纯单调可逆线性函数 */
export function layerOffsetY(p: number, layer: LayerId, speeds: SpeedMultipliers): number {
  const base = clamp01(p) * 14
  return base * speeds[layer]
}

export function layerOffsetX(p: number, layer: LayerId, speeds: SpeedMultipliers): number {
  const sway = (clamp01(p) - 0.5) * 3
  return sway * speeds[layer] * 0.35
}

export function inverseProgressFromLayerY(
  offsetY: number,
  layer: LayerId,
  speeds: SpeedMultipliers,
): number {
  const speed = speeds[layer]
  if (speed === 0) return 0
  return clamp01(offsetY / (14 * speed))
}

export function pointerParallax(
  layer: LayerId,
  normX: number,
  normY: number,
  enabled: boolean,
): { x: number; y: number } {
  if (!enabled) return { x: 0, y: 0 }
  const oppose = layer === "near" ? -1 : layer === "mid" ? -0.55 : 1
  return {
    x: normX * 2.2 * oppose,
    y: normY * 1.6 * oppose,
  }
}

export function finePointerParallaxEnabled(
  coarsePointer: boolean,
  reducedMotion: boolean,
): boolean {
  return !coarsePointer && !reducedMotion
}