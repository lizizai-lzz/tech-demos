/** 程序生成的「鱼鳞纹」二次元风样张（原创，非上游 examples） */
export function createSampleImageData(
  width = 384,
  height = 288
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const sky = 0.72 + 0.06 * Math.sin(x * 0.02)
      const ground = 0.35 + 0.08 * Math.cos(y * 0.03)
      const base = y < height * 0.55 ? sky : ground

      const scaleRipple =
        0.04 *
        Math.sin(x * 0.35 + y * 0.22) *
        Math.cos(x * 0.18 - y * 0.31)
      const fish =
        0.03 *
        ((x + y) % 3 === 0 ? 1 : -1) *
        Math.sin(x * 0.9) *
        Math.sin(y * 0.85)

      const hairBand = y > height * 0.22 && y < height * 0.38
      const face = hairBand && x > width * 0.28 && x < width * 0.72
      let r = base + scaleRipple + fish
      let g = base * 0.92 + scaleRipple * 0.8 + fish
      let b = base * 1.08 + scaleRipple * 0.6 - fish * 0.5

      if (face) {
        r = 0.92 + fish * 0.5
        g = 0.78 + scaleRipple
        b = 0.72 + fish
      }
      const outline =
        Math.abs(x - width * 0.5) < 2 && y > height * 0.25 && y < height * 0.75
      if (outline) {
        r = 0.12
        g = 0.1
        b = 0.18
      }

      data[i] = Math.round(Math.max(0, Math.min(1, r)) * 255)
      data[i + 1] = Math.round(Math.max(0, Math.min(1, g)) * 255)
      data[i + 2] = Math.round(Math.max(0, Math.min(1, b)) * 255)
      data[i + 3] = 255
    }
  }
  return new ImageData(data, width, height)
}

export async function sampleImageBlob(): Promise<Blob> {
  const id = createSampleImageData()
  const canvas = document.createElement('canvas')
  canvas.width = id.width
  canvas.height = id.height
  const ctx = canvas.getContext('2d')!
  ctx.putImageData(id, 0, 0)
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('样张生成失败'))), 'image/png')
  })
}