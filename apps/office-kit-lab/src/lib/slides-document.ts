import type { Slides } from '@extend-ai/slides'

export type SlideManifest = {
  id: string
  slideIndex: number
  sourcePart?: string
  blockIds?: string[]
}

export type PresentationBundle = {
  blocks?: Array<Record<string, unknown>>
  slides?: SlideManifest[]
  assets?: Record<string, unknown>
}

export type SlideParseResult = {
  parseMs: number
  bundle: PresentationBundle
  htmlBySlide: string[]
  exportMs: number
}

export function blocksForSlide(
  bundle: PresentationBundle,
  slideIndex: number,
): Array<Record<string, unknown>> {
  const slide = bundle.slides?.[slideIndex]
  if (!slide?.blockIds?.length) return []
  const ids = new Set(slide.blockIds)
  return (bundle.blocks ?? []).filter((b) => ids.has(String(b.id)))
}

export function parsePresentationBytes(slides: Slides, bytes: Uint8Array): SlideParseResult {
  const t0 = performance.now()
  slides.parse_presentation(bytes)
  const parseMs = performance.now() - t0

  const bundle = JSON.parse(slides.parse_presentation_bundle_wasm(bytes, '{}')) as PresentationBundle

  const t1 = performance.now()
  const exported = JSON.parse(
    slides.export_presentation_wasm(
      JSON.stringify({
        blocks: bundle.blocks,
        assets: bundle.assets ?? {},
      }),
    ),
  ) as { content?: string; blockContent?: Record<string, string> }

  const exportMs = performance.now() - t1
  const blockContent = exported.blockContent ?? {}

  const htmlBySlide =
    bundle.slides?.map((slide, index) => {
      const parts = (slide.blockIds ?? [])
        .map((id) => blockContent[id])
        .filter(Boolean)
      if (parts.length) return parts.join('\n')
      if (index === 0 && exported.content) return exported.content
      return `<p class="text-muted-foreground">第 ${index + 1} 页（${slide.id}）</p>`
    }) ?? []

  return { parseMs, bundle, htmlBySlide, exportMs }
}