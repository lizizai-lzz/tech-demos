import type { Stroke } from 'sketch-svg-match'
import type { RasterBitmap } from '../../vendor/sketch-svg-match/types.ts'
import {
  extractContours,
  normalizeBitmap,
  rasterizeStrokes,
} from '../../vendor/sketch-svg-match/preprocess'
import { rasterizeIconSvg } from '../../vendor/sketch-svg-match/svg-rasterizer'
import { iconBodyForId } from './icon-sets'

type IconBody = NonNullable<ReturnType<typeof iconBodyForId>>

/** 笔迹 → 32×32 轮廓栅格（与匹配管线一致）。 */
export function strokesToContourBitmap(strokes: readonly Stroke[]): RasterBitmap {
  const raw = rasterizeStrokes(strokes, 32)
  const normalized = normalizeBitmap(raw, 32)
  return extractContours(normalized, 0.08)
}

export function iconIdToContourBitmap(icon: IconBody): RasterBitmap {
  const raw = rasterizeIconSvg({
    id: 'preview',
    body: icon.body,
    width: icon.width,
    height: icon.height,
    left: icon.left,
    top: icon.top,
  }, 32)
  const normalized = normalizeBitmap(raw, 32)
  return extractContours(normalized, 0.08)
}

/** 将 Float32 墨度/轮廓画到 Canvas 上。 */
export function paintBitmap(
  ctx: CanvasRenderingContext2D,
  bitmap: RasterBitmap,
  size: number,
  ink = '#0a0a0a',
  bg = '#f4f4f5',
) {
  const { width, height, data } = bitmap
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, size, size)
  const cellW = size / width
  const cellH = size / height
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = data[y * width + x]
      if (v <= 0.02)
        continue
      ctx.fillStyle = ink
      ctx.globalAlpha = Math.min(1, v)
      ctx.fillRect(x * cellW, y * cellH, cellW + 0.5, cellH + 0.5)
    }
  }
  ctx.globalAlpha = 1
}