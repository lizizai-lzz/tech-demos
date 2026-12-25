export type SceneKind = 'cloth' | 'soft'

export type ClothPresetId = 'silk' | 'cotton' | 'denim' | 'canvas'
export type SoftPresetId = 'jelly' | 'rubber' | 'foam' | 'firmGel'

export interface PlaygroundTelemetry {
  fps: number
  vertexCount: number
  backendLabel: string
  cpuFallback: boolean
}

export const CLOTH_PRESET_LABELS: Record<ClothPresetId, string> = {
  silk: '丝绸',
  cotton: '棉布',
  denim: '牛仔',
  canvas: '帆布',
}

export const SOFT_PRESET_LABELS: Record<SoftPresetId, string> = {
  jelly: '果冻',
  rubber: '橡胶',
  foam: '泡沫',
  firmGel: '硬凝胶',
}