/** Ming-Image 协议：归一化 0–999 的 xyxy → 画布像素（左上原点）。 */
export type NormalizedXyxy = [number, number, number, number]

export type PixelRect = {
  x: number
  y: number
  width: number
  height: number
}

export function normalizedXyxyToPixelRect(
  box: NormalizedXyxy,
  canvasWidth: number,
  canvasHeight: number,
): PixelRect {
  const [x0, y0, x1, y1] = box
  const left = (x0 / 999) * canvasWidth
  const top = (y0 / 999) * canvasHeight
  const right = (x1 / 999) * canvasWidth
  const bottom = (y1 / 999) * canvasHeight
  return {
    x: left,
    y: top,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  }
}