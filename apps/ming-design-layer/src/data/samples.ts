import { GENERATED_MANIFESTS } from './manifests.generated'
import type { SampleManifest, WorkbenchMode } from './types'

export const MODE_LABELS: Record<WorkbenchMode, string> = {
  design: '一般设计拆层',
  character: '角色绑定拆层',
  bbox: '框选提取',
}

export const SAMPLES: SampleManifest[] = GENERATED_MANIFESTS

export function getSampleByMode(mode: WorkbenchMode): SampleManifest {
  const found = SAMPLES.find((s) => s.mode === mode)
  if (!found) throw new Error(`unknown mode: ${mode}`)
  return found
}

export function assetUrl(sampleId: string, file: string): string {
  return `/samples/${sampleId}/${file}`
}