/**
 * 计算预缩后的宽高（与上游 gpt-anime-denoise 一致：按比例四舍五入，至少 1 像素）。
 */
export function prescaleDimensions(
  width: number,
  height: number,
  ratioPercent: number
): { width: number; height: number } {
  if (!Number.isFinite(ratioPercent) || ratioPercent <= 0 || ratioPercent > 100) {
    throw new Error('预缩比例须在 (0, 100] 之间')
  }
  const down = ratioPercent / 100
  return {
    width: Math.max(1, Math.round(width * down)),
    height: Math.max(1, Math.round(height * down)),
  }
}