import type { CarDef, RaceSnapshot } from '../physics/types'

export type RendererKind = 'vgpu' | 'canvas2d'

export type RendererBackend = {
  kind: RendererKind
  label: string
  resize(): void
  render(snapshot: RaceSnapshot, defs: CarDef[]): void
  dispose(): void
}