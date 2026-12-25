import type { QualityId } from './params'

export type LabPresetId =
  | 'campfire'
  | 'torch'
  | 'candle'
  | 'gas'
  | 'afterburner'
  | 'lava'

export type PaletteId =
  | 'flame'
  | 'gas'
  | 'copper'
  | 'sodium'
  | 'lithium'
  | 'potassium'
  | 'strontium'
  | 'boron'
  | 'jet'
  | 'methane'
  | 'vacuum'
  | 'xenon'
  | 'arc'
  | 'wisp'

export interface CameraFrame {
  position: [number, number, number]
  target: [number, number, number]
  fov: number
}

export interface LabPresetMeta {
  id: LabPresetId
  label: string
  /** FireyJS 预设键（界面用等宽标签展示） */
  fireyId: string
  kind: 'fire' | 'lava'
  fireyPreset: string
  soundProfile: string
  defaultPalette: PaletteId
  frame: CameraFrame
  floorRadius: number
}

export const LAB_PRESETS: LabPresetMeta[] = [
  {
    id: 'campfire',
    label: '篝火',
    fireyId: 'campfire',
    kind: 'fire',
    fireyPreset: 'campfire',
    soundProfile: 'wood',
    defaultPalette: 'flame',
    frame: { position: [2.4, 1.55, 2.85], target: [0, 0.62, 0], fov: 42 },
    floorRadius: 6,
  },
  {
    id: 'torch',
    label: '火把',
    fireyId: 'torch',
    kind: 'fire',
    fireyPreset: 'torch',
    soundProfile: 'torch',
    defaultPalette: 'flame',
    frame: { position: [1.05, 1.15, 1.65], target: [0, 0.72, 0], fov: 38 },
    floorRadius: 4,
  },
  {
    id: 'candle',
    label: '蜡烛',
    fireyId: 'candle',
    kind: 'fire',
    fireyPreset: 'candle',
    soundProfile: 'wick',
    defaultPalette: 'flame',
    frame: { position: [0.42, 0.38, 0.58], target: [0, 0.14, 0], fov: 35 },
    floorRadius: 2.2,
  },
  {
    id: 'gas',
    label: '燃气灶焰',
    fireyId: 'gas',
    kind: 'fire',
    fireyPreset: 'gas',
    soundProfile: 'gas',
    defaultPalette: 'gas',
    frame: { position: [0.55, 0.35, 0.68], target: [0, 0.04, 0], fov: 32 },
    floorRadius: 2.5,
  },
  {
    id: 'afterburner',
    label: '加力燃烧室',
    fireyId: 'afterburner',
    kind: 'fire',
    fireyPreset: 'afterburner',
    soundProfile: 'afterburner',
    defaultPalette: 'jet',
    frame: { position: [4.8, 1.35, 5.2], target: [0, 1.2, 0], fov: 44 },
    floorRadius: 9,
  },
  {
    id: 'lava',
    label: '熔岩池',
    fireyId: 'lava',
    kind: 'lava',
    fireyPreset: 'lava',
    soundProfile: 'embers',
    defaultPalette: 'strontium',
    frame: { position: [3.6, 2.1, 4.4], target: [0, 0.35, 0], fov: 48 },
    floorRadius: 11,
  },
]

export const PALETTE_CATALOG: {
  id: PaletteId
  label: string
  hint: string
}[] = [
  { id: 'flame', label: '天然火焰', hint: '碳氢化合物燃烧' },
  { id: 'gas', label: '本生灯蓝焰', hint: '完全燃烧' },
  { id: 'copper', label: '铜盐绿焰', hint: 'Cu²⁺ 焰色反应' },
  { id: 'sodium', label: '钠盐金黄', hint: 'Na⁺ 589 nm' },
  { id: 'lithium', label: '锂盐品红', hint: 'Li⁺ 焰色' },
  { id: 'potassium', label: '钾盐淡紫', hint: 'K⁺ 焰色' },
  { id: 'strontium', label: '锶盐猩红', hint: 'Sr²⁺ 焰色' },
  { id: 'boron', label: '硼焰绿色', hint: 'B 化合物' },
  { id: 'jet', label: '喷气羽流', hint: '涡轮尾焰' },
  { id: 'methane', label: '甲烷蓝焰', hint: 'CH₄ 氧化' },
  { id: 'vacuum', label: '真空羽流', hint: '低压扩张' },
  { id: 'xenon', label: '氙离子蓝', hint: '霍尔推进器' },
  { id: 'arc', label: '电弧白蓝', hint: '等离子弧' },
  { id: 'wisp', label: '幽冥灵火', hint: '非物理艺术谱' },
]

export function getPresetMeta(id: LabPresetId): LabPresetMeta {
  const preset = LAB_PRESETS.find((p) => p.id === id)
  if (!preset) throw new RangeError(`未知实验预设：${id}`)
  return preset
}

export function cameraDistance(frame: CameraFrame): number {
  const [px, py, pz] = frame.position
  const [tx, ty, tz] = frame.target
  const dx = px - tx
  const dy = py - ty
  const dz = pz - tz
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

export function resolvePaletteForPreset(
  presetId: LabPresetId,
  palette: PaletteId,
): PaletteId {
  const meta = getPresetMeta(presetId)
  const exists = PALETTE_CATALOG.some((p) => p.id === palette)
  return exists ? palette : meta.defaultPalette
}

export function qualityPixelRatio(quality: QualityId): number {
  const map: Record<QualityId, number> = {
    preview: 1,
    balanced: 1.25,
    high: 1.6,
  }
  return map[quality]
}