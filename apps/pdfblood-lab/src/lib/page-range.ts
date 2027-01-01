/** 将用户输入的页码范围规范化为 pdfblood 的 PageSpec 字符串（如 `1-3,5`）。 */
export function normalizePageRange(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) {
    throw new Error('请输入页码范围，例如 1-3 或 1,3,5')
  }
  const parts = trimmed.split(',').map((p) => p.trim())
  const ranges: string[] = []
  for (const part of parts) {
    if (!part) continue
    if (/^\d+$/.test(part)) {
      const n = Number(part)
      if (n < 1) throw new Error(`页码须 ≥ 1：${part}`)
      ranges.push(String(n))
      continue
    }
    const m = /^(\d+)-(\d+)$/.exec(part)
    if (m) {
      const a = Number(m[1])
      const b = Number(m[2])
      if (a < 1 || b < 1 || a > b) throw new Error(`无效范围：${part}`)
      ranges.push(`${a}-${b}`)
      continue
    }
    throw new Error(`无法解析片段：${part}`)
  }
  if (ranges.length === 0) throw new Error('页码范围不能为空')
  return ranges.join(',')
}

/** 解析规范字符串为页码集合（用于预览）。 */
export function expandPageRange(spec: string, maxPage: number): number[] {
  const pages = new Set<number>()
  for (const part of spec.split(',')) {
    const trimmed = part.trim()
    if (/^\d+$/.test(trimmed)) {
      const n = Number(trimmed)
      if (n >= 1 && n <= maxPage) pages.add(n)
      continue
    }
    const m = /^(\d+)-(\d+)$/.exec(trimmed)
    if (m) {
      const a = Number(m[1])
      const b = Number(m[2])
      for (let i = a; i <= b && i <= maxPage; i++) {
        if (i >= 1) pages.add(i)
      }
    }
  }
  return [...pages].sort((a, b) => a - b)
}