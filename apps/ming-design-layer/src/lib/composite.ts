export type Rgba = [number, number, number, number]

export function createEmptyBuffer(width: number, height: number): Uint8ClampedArray {
  return new Uint8ClampedArray(width * height * 4)
}

export function fillRect(
  buffer: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Rgba,
) {
  const x0 = Math.max(0, Math.floor(x))
  const y0 = Math.max(0, Math.floor(y))
  const x1 = Math.min(width, Math.ceil(x + w))
  const y1 = Math.min(height, Math.ceil(y + h))
  const [r, g, b, a] = color
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const i = (py * width + px) * 4
      buffer[i] = r
      buffer[i + 1] = g
      buffer[i + 2] = b
      buffer[i + 3] = a
    }
  }
}

export function fillCircle(
  buffer: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  color: Rgba,
) {
  const r2 = radius * radius
  const x0 = Math.max(0, Math.floor(cx - radius))
  const y0 = Math.max(0, Math.floor(cy - radius))
  const x1 = Math.min(width, Math.ceil(cx + radius))
  const y1 = Math.min(height, Math.ceil(cy + radius))
  const [r, g, b, a] = color
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const dx = px - cx
      const dy = py - cy
      if (dx * dx + dy * dy <= r2) {
        const i = (py * width + px) * 4
        buffer[i] = r
        buffer[i + 1] = g
        buffer[i + 2] = b
        buffer[i + 3] = a
      }
    }
  }
}

function over(src: Rgba, dst: Rgba): Rgba {
  const sa = src[3] / 255
  const da = dst[3] / 255
  const outA = sa + da * (1 - sa)
  if (outA <= 0) return [0, 0, 0, 0]
  const outR = (src[0] * sa + dst[0] * da * (1 - sa)) / outA
  const outG = (src[1] * sa + dst[1] * da * (1 - sa)) / outA
  const outB = (src[2] * sa + dst[2] * da * (1 - sa)) / outA
  return [Math.round(outR), Math.round(outG), Math.round(outB), Math.round(outA * 255)]
}

export function compositeLayerOnto(
  base: Uint8ClampedArray,
  layer: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(base)
  const n = width * height
  for (let p = 0; p < n; p++) {
    const i = p * 4
    const src: Rgba = [layer[i], layer[i + 1], layer[i + 2], layer[i + 3]]
    const dst: Rgba = [out[i], out[i + 1], out[i + 2], out[i + 3]]
    const blended = over(src, dst)
    out[i] = blended[0]
    out[i + 1] = blended[1]
    out[i + 2] = blended[2]
    out[i + 3] = blended[3]
  }
  return out
}

export function compositeLayers(
  layers: Uint8ClampedArray[],
  width: number,
  height: number,
): Uint8ClampedArray {
  let acc = createEmptyBuffer(width, height)
  for (const layer of layers) {
    acc = compositeLayerOnto(acc, layer, width, height)
  }
  return acc
}

export function buffersClose(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
  tolerance = 2,
): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (Math.abs(a[i] - b[i]) > tolerance) return false
  }
  return true
}