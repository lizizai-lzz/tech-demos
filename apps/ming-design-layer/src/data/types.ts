import type { NormalizedXyxy } from '@/lib/bbox'

export type DemoMode = 'design' | 'character' | 'bbox'

export type LayerDef = {
  id: string
  name: string
  file: string
  defaultVisible: boolean
}

export type BboxPreset = {
  id: string
  label: string
  xyxy: NormalizedXyxy
  extractLayerId: string
  hideLayerIds: string[]
}

export type SampleManifest = {
  id: string
  mode: DemoMode
  title: string
  description: string
  width: number
  height: number
  original: string
  layers: LayerDef[]
  bboxes?: BboxPreset[]
}

export type WorkbenchMode = DemoMode