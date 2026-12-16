import {
  DEFAULT_STEPS,
  MAX_STEPS,
  MIN_STEPS,
  SIZE_PRESETS,
  type SizePreset,
} from './models'

const SIZE_MULTIPLE = 16
const MIN_SIDE = 16

/** 将边长向下取整到模型要求的 16 倍数（最低 16）。 */
export function normalizeSide(length: number): number {
  if (!Number.isFinite(length)) {
    return SIZE_PRESETS[0]
  }
  const floored = Math.floor(length)
  const snapped = Math.floor(floored / SIZE_MULTIPLE) * SIZE_MULTIPLE
  return Math.max(MIN_SIDE, snapped)
}

export function isAllowedPreset(size: number): size is SizePreset {
  return (SIZE_PRESETS as readonly number[]).includes(size)
}

export function resolveDimensions(
  preset: SizePreset,
): { width: number; height: number } {
  const side = normalizeSide(preset)
  return { width: side, height: side }
}

export function clampSteps(steps: number): number {
  if (!Number.isFinite(steps)) {
    return DEFAULT_STEPS
  }
  return Math.min(MAX_STEPS, Math.max(MIN_STEPS, Math.round(steps)))
}

export type SeedParseResult =
  | { ok: true; seed: number }
  | { ok: false; error: string }

/** 解析用户输入的 seed；空字符串表示随机。 */
export function parseSeedInput(raw: string, random: () => number = Math.random): SeedParseResult {
  const trimmed = raw.trim()
  if (trimmed === '') {
    const seed = Math.floor(random() * 2 ** 31)
    return { ok: true, seed }
  }
  if (!/^-?\d+$/.test(trimmed)) {
    return { ok: false, error: 'Seed 须为整数' }
  }
  const n = Number(trimmed)
  if (!Number.isSafeInteger(n)) {
    return { ok: false, error: 'Seed 超出安全整数范围' }
  }
  return { ok: true, seed: n >>> 0 }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}