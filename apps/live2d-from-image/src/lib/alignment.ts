/** 画布逻辑尺寸，与角色绘制一致 */
export const CANVAS_W = 360
export const CANVAS_H = 520

export type LayerFootprint = {
  id: string
  /** 对齐后的目标位置 */
  x: number
  y: number
  w: number
  h: number
  /** 拆层后的错位偏移 */
  misalignX: number
  misalignY: number
}

export type Vec2 = { x: number; y: number }

/** 将对齐所需的偏移量（抵消 misalign） */
export function computeAlignmentOffsets(layers: LayerFootprint[]): Record<string, Vec2> {
  const out: Record<string, Vec2> = {}
  for (const layer of layers) {
    out[layer.id] = { x: -layer.misalignX, y: -layer.misalignY }
  }
  return out
}

/** 将偏移应用到图层位置，得到当前绘制矩形 */
export function layerRects(
  layers: LayerFootprint[],
  extraOffsets: Record<string, Vec2> = {},
): Array<{ id: string; x: number; y: number; w: number; h: number }> {
  return layers.map((l) => {
    const extra = extraOffsets[l.id] ?? { x: 0, y: 0 }
    return {
      id: l.id,
      x: l.x + l.misalignX + extra.x,
      y: l.y + l.misalignY + extra.y,
      w: l.w,
      h: l.h,
    }
  })
}

export function rasterizeRects(
  rects: Array<{ x: number; y: number; w: number; h: number }>,
  gridW: number,
  gridH: number,
  canvasW = CANVAS_W,
  canvasH = CANVAS_H,
): boolean[] {
  const mask = new Array<boolean>(gridW * gridH).fill(false)
  for (const r of rects) {
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const px = ((gx + 0.5) / gridW) * canvasW
        const py = ((gy + 0.5) / gridH) * canvasH
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          mask[gy * gridW + gx] = true
        }
      }
    }
  }
  return mask
}

export function computeMaskIoU(a: boolean[], b: boolean[]): number {
  let inter = 0
  let union = 0
  for (let i = 0; i < a.length; i++) {
    if (a[i] || b[i]) union++
    if (a[i] && b[i]) inter++
  }
  return union === 0 ? 1 : inter / union
}

/** 合成轮廓与原图（对齐目标）的 IoU */
export function compositeSilhouetteIoU(
  layers: LayerFootprint[],
  extraOffsets: Record<string, Vec2> = {},
  gridW = 72,
  gridH = 104,
): number {
  const aligned = layerRects(
    layers.map((l) => ({ ...l, misalignX: 0, misalignY: 0 })),
  )
  const current = layerRects(layers, extraOffsets)
  const refMask = rasterizeRects(aligned, gridW, gridH)
  const curMask = rasterizeRects(current, gridW, gridH)
  return computeMaskIoU(refMask, curMask)
}

/** 检测矩形重叠区域（用于高亮） */
export function findOverlapCells(
  rects: Array<{ x: number; y: number; w: number; h: number }>,
  gridW: number,
  gridH: number,
): boolean[] {
  const counts = new Array<number>(gridW * gridH).fill(0)
  for (const r of rects) {
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const px = ((gx + 0.5) / gridW) * CANVAS_W
        const py = ((gy + 0.5) / gridH) * CANVAS_H
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          counts[gy * gridW + gx]++
        }
      }
    }
  }
  return counts.map((c) => c >= 2)
}