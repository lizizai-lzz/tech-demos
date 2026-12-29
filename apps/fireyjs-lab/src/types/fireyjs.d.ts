declare module 'fireyjs' {
  export const palettes: Record<string, { light: number; core: readonly number[] }>
  export function createFire(options?: Record<string, unknown>): Promise<{
    object: import('three').Object3D
    light: import('three').PointLight | null
    state: { lit: boolean; power: number; radiance: number }
    set: (opts: Record<string, unknown>) => void
    update: (seconds: number) => { power?: number; radiance?: number }
    ignite: (time?: number) => void
    extinguish: (time?: number) => void
    needsFrame: boolean
    dispose: () => void
  }>
  export function createLava(options?: Record<string, unknown>): Promise<{
    object: import('three').Object3D
    state: { lit: boolean; power: number; radiance: number }
    set: (opts: Record<string, unknown>) => void
    update: (seconds: number) => { power?: number; radiance?: number }
    ignite: () => void
    extinguish: (rate?: number) => void
    needsFrame: boolean
    dispose: () => void
  }>
  export function createFireSound(options?: Record<string, unknown>): {
    set: (patch: Record<string, unknown>) => boolean
    dispose: () => void
  }
  export function prepareFireSound(context: AudioContext): Promise<void>
}