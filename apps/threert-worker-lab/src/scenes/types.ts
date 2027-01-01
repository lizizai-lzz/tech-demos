import type { SimBounds } from '@/lib/simulationCore'
import type * as THREE from 'three'

export type SceneKind = 'library' | 'atrium' | 'gallery'

export interface SceneDefinition {
  kind: SceneKind
  label: string
  description: string
  bounds: SimBounds
  build: (scene: THREE.Scene) => void
  cameraPosition: [number, number, number]
  lookAt: [number, number, number]
}