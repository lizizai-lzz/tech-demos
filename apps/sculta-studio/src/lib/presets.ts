export type PresetId =
  | 'flange'
  | 'enclosure'
  | 'smooth_bracket'
  | 'assembly'

export interface ScultaPreset {
  id: PresetId
  label: string
  description: string
  code: string
  /** 多部件装配时使用场景导出 */
  sceneExport?: boolean
  /** 展示体检指标时优先取名的部件 */
  focusPart?: string
}

export const SCULTA_PRESETS: ScultaPreset[] = [
  {
    id: 'flange',
    label: '法兰盘',
    description: '倒角语义、中心孔与四角螺栓孔（CSG 布尔）',
    focusPart: 'flange',
    code: `flange = box(4, 2, 0.4)
  | mat("brushed_steel", color=(0.55, 0.68, 0.85), metallic=0.9, roughness=0.25)
  | cut(cyl(0.5, 1.0))
  | cut(cyl(0.25, 1.0), at=[(-1.4,-0.5,0), (-1.4,0.5,0), (1.4,-0.5,0), (1.4,0.5,0)])
  | bevel(vertical, 0.08, segs=2)`,
  },
  {
    id: 'enclosure',
    label: '抽壳外壳',
    description: 'vertical 倒角 + 顶面开口抽壳',
    focusPart: 'enclosure',
    code: `enclosure = box(3.0, 2.0, 1.0, z0=0)
  | bevel(vertical, 0.2, segs=3)
  | shell(0.15, open_top=true)
  | mat("anodized_teal", color=(0.18, 0.56, 0.60), metallic=0.7, roughness=0.35)`,
  },
  {
    id: 'smooth_bracket',
    label: '平滑 SDF 支架',
    description: 'smooth_add C¹ 融合臂与底座',
    focusPart: 'smooth_bracket',
    code: `_arm = box(2.2, 0.35, 0.35)
_foot = box(0.35, 1.0, 0.35) | align(axis="x", mode="min", val=-1.05)
smooth_bracket = _arm | smooth_add(_foot, 0.12)
  | mat("aluminum", color=(0.72, 0.74, 0.78), metallic=0.85, roughness=0.3)`,
  },
  {
    id: 'assembly',
    label: '多部件装配',
    description: '独立命名的底板与立柱（场景 GLB）',
    sceneExport: true,
    focusPart: 'base',
    code: `base = box(4, 3, 0.4, z0=0)
  | mat("base_mat", color=(0.25, 0.28, 0.34))
post = cyl(0.35, 1.8, z0=0.4)
  | mat("steel", color=(0.7, 0.72, 0.76), metallic=0.8)`,
  },
]

export function getPreset(id: PresetId): ScultaPreset {
  const preset = SCULTA_PRESETS.find((p) => p.id === id)
  if (!preset) throw new Error(`未知预设：${id}`)
  return preset
}

export function pickFocusInvariants(
  parts: Record<string, { watertight: boolean; non_manifold_edges: number; volume: number }>,
  focusPart?: string,
) {
  const names = Object.keys(parts)
  if (focusPart && parts[focusPart]) return { part: focusPart, ...parts[focusPart] }
  const last = names.at(-1)
  if (last) return { part: last, ...parts[last] }
  return null
}