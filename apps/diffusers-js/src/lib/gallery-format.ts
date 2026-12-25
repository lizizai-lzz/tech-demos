export type GallerySummaryInput = {
  modelId: string
  width: number
  height: number
  steps?: number
  seed: number
  durationMs: number
  upscaleFactor?: number
}

function shortModelId(modelId: string): string {
  const parts = modelId.split('/')
  return parts.length > 1 ? parts[parts.length - 1]! : modelId
}

function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '—'
  if (ms < 1000) return `${Math.round(ms)} ms`
  return `${(ms / 1000).toFixed(1)} s`
}

/** 画廊卡片下方的参数摘要（纯函数，便于测试）。 */
export function formatGallerySummary(input: GallerySummaryInput): string {
  const model = shortModelId(input.modelId)
  const size = `${input.width}×${input.height}`
  const steps =
    input.steps !== undefined ? ` · ${input.steps} 步` : ''
  const up =
    input.upscaleFactor !== undefined
      ? ` · ${input.upscaleFactor}× 超分`
      : ''
  const dur = formatDuration(input.durationMs)
  return `${model} · ${size}${steps} · seed ${input.seed}${up} · ${dur}`
}