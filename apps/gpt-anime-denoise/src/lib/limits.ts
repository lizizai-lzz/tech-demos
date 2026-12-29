/** 与浏览器移植版一致的尺寸护栏 */
export const MAX_FILE_BYTES = 1024 ** 3
export const MAX_PIXELS = 16_777_216

export function validateFile(size: number): void {
  if (size > MAX_FILE_BYTES) {
    throw new Error('源文件超过 1 GiB，请压缩后再试')
  }
}

export function validateDimensions(w: number, h: number): void {
  if (
    Math.min(w, h) < 16 ||
    Math.max(w, h) > 16384 ||
    w * h > MAX_PIXELS
  ) {
    throw new Error(
      '图片尺寸超出范围：至少 16×16，最多 1677 万像素，单边不超过 16384'
    )
  }
}