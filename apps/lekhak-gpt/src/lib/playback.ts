/** 将播放进度（0–1）换算为笔画时间轴上的毫秒 */
export function msFromProgress(progress: number, durationMs: number): number {
  const p = Math.min(1, Math.max(0, progress))
  return p * Math.max(0, durationMs)
}

/** 将当前毫秒位置换算为进度（0–1） */
export function progressFromMs(ms: number, durationMs: number): number {
  if (durationMs <= 0) return 0
  return Math.min(1, Math.max(0, ms / durationMs))
}

/** 按速度倍率，把墙上时钟经过的时间换算为动画时间轴毫秒 */
export function animationMsFromElapsed(
  elapsedWallMs: number,
  speed: number,
  pausedAtMs: number,
): number {
  const rate = speed > 0 ? speed : 1
  return pausedAtMs + elapsedWallMs * rate
}