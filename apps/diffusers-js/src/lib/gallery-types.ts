export type GalleryItem = {
  id: string
  kind: 'txt2img' | 'upscale'
  prompt?: string
  modelId: string
  width: number
  height: number
  steps?: number
  seed: number
  durationMs: number
  objectUrl: string
  upscaleFactor?: number
  /** 超分条目指向的原图 id */
  sourceId?: string
}

export function createGalleryId(): string {
  return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}