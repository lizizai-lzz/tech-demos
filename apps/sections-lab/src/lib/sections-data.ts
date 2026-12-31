import presetsJson from '@/sections-core/presets.json'
import recordsJson from '@/sections-core/records.json'

export type ViewMode = 'live' | 'studio' | 'map'

export type SpecimenRecord = {
  documented: string
  model: string
  unknown: string
  parts: [string, string][]
  links: [string, string][]
  detail: number[]
}

export type Chapter = {
  title: string
  tag: string
  story: string
  hint: string
}

export const CHAPTERS: Chapter[] = [
  {
    title: 'Deep-groove bearing',
    tag: '6205   /   Ø 52 mm',
    story:
      'Nine balls run between two grooved rings. A riveted cage keeps them apart.',
    hint: 'Drag to orbit the part.',
  },
  {
    title: 'Baseball',
    tag: 'Cushioned cork   /   Ø 73.6 mm',
    story:
      'Layers of wound yarn surround a cork and rubber centre. The stitched hide holds the cover closed.',
    hint: 'Slide Offset to cut deeper.',
  },
  {
    title: 'Power conductor',
    tag: 'ACSR Drake   /   Ø 28.11 mm',
    story:
      'Steel takes the pull. Two layers of aluminium carry current and twist in opposite directions.',
    hint: 'Turn the plane with Yaw and Tilt.',
  },
  {
    title: 'Spark plug',
    tag: 'Resistor type   /   M14 × 1.25',
    story:
      'Copper draws heat away from the firing tip. A 0.8 mm gap separates the tip from the bent ground strap.',
    hint: 'Scroll to zoom. Shift-drag to pan.',
  },
  {
    title: 'Ruby grapefruit',
    tag: 'Seedless   /   ≈ 104 mm',
    story:
      'Thin membranes separate the segments. Inside each one, elongated sacs hold the juice.',
    hint: 'Click a surface to identify it.',
  },
  {
    title: 'Pine billet',
    tag: 'Softwood   /   76 mm long',
    story:
      'An oblique cut turns nested growth layers into arches. The darker bands are dense latewood.',
    hint: 'Use the X, Y and Z cuts to compare.',
  },
  {
    title: 'Amethyst geode',
    tag: 'Quartz   /   ≈ 130 mm',
    story:
      'Agate bands line the host rock. Violet crystal tips point into a pocket of open space.',
    hint: 'Face cut aligns the camera with the plane.',
  },
  {
    title: 'Oil filter',
    tag: 'Spin-on   /   Ø 78 mm',
    story:
      'Oil crosses the folded paper and enters the perforated tube. A spring holds the bypass valve shut.',
    hint: 'Choose Detail for a second section.',
  },
  {
    title: 'Loudspeaker',
    tag: 'Moving coil   /   Ø 200 mm',
    story:
      'A copper winding sits in a narrow magnetic gap. The corrugated spider centres it as the cone moves.',
    hint: 'Select a part in the key to highlight it.',
  },
  {
    title: 'Sandwich panel',
    tag: 'Aluminium core   /   52 × 36 mm',
    story:
      'A thin honeycomb holds two stiff skins apart. Most of the space between the skins is air.',
    hint: 'Save a still of any view with PNG.',
  },
]

/** 上游 macro.json */
export const MACRO_PRESETS: number[][] = [
  [32, -15, -18, 1.83, -7, 5, 0.82, 0, 0.55, 0.06, 0.039, -12, 1, 3],
  [53, -5, 35, 1.3, 0, 0, 5, 0.14, 0, 0.21, 0.014, 26, 0.86, 0],
  [30, -6, 15, 1.4, -21, 5, 15, 0, 0, 0.51, 0.07, 32, 1, 0],
  [51, -8, 61, 2.36, 0, 0, 0.35, -0.43, -0.28, 0.08, 0.048, 33, 0.78, 0],
  [38, 9, 12, 1.42, 0, 0, 3, 0.07, 0.12, 0.05, 0.025, -8, 0.81, 0],
  [111, 15, 52, 1.24, 66, 0, 5, 0, 0, 0.23, 0.051, 22, 0.88, 0],
  [17, -18, 32, 1.69, 0, 0, 3, 0.18, 0.07, -0.19, 0.029, 4, 0.83, 0],
  [32, 28, 27, 1.28, 0, 17, 4, 0.03, 0.17, 0.07, 0.061, -29, 0.72, 0],
  [32, 12, 14, 2.34, 0, 0, 0, -0.05, -0.167, 0.18, 0.055, -21, 0.83, 4],
  [17, -31, 23, 1.66, -18, 3, 5, 0, 0, 0.14, 0.021, 31, 0.94, 0],
]

export function parsePresets(raw: unknown): number[][] {
  if (!Array.isArray(raw)) throw new Error('presets.json 应为二维数组')
  return raw.map((row, i) => {
    if (!Array.isArray(row)) throw new Error(`presets[${i}] 无效`)
    return row.map(Number)
  })
}

export function parseRecords(raw: unknown): SpecimenRecord[] {
  if (!Array.isArray(raw)) throw new Error('records.json 应为数组')
  return raw.map((item, i) => {
    const rec = item as SpecimenRecord
    if (!rec.parts?.length) throw new Error(`records[${i}] 缺少 parts`)
    return rec
  })
}

export const PRESETS = parsePresets(presetsJson)
export const RECORDS = parseRecords(recordsJson)

export const SPECIMEN_COUNT = RECORDS.length

export function scaleForSpecimen(index: number): number {
  return PRESETS[index]?.[0] ?? 50
}

export function mainCutState(index: number): number[] {
  const p = PRESETS[index]
  return [...p.slice(1, 8), 0, 0, 0, 0, 0, 1, 0]
}

export function detailCutState(index: number): number[] {
  const base = mainCutState(index)
  const detail = RECORDS[index].detail
  return [...detail, ...base.slice(9)]
}

export function macroState(index: number, studioAvailable: boolean): {
  m: number[]
  mode: ViewMode
} {
  const m = [...MACRO_PRESETS[index]]
  return { m, mode: studioAvailable ? 'studio' : 'live' }
}

export function keepOptionFor(index: number): number {
  return MACRO_PRESETS[index][13] ?? 0
}