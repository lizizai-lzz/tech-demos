import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { loadSlides } from '@extend-ai/slides'
import { blocksForSlide, parsePresentationBytes } from './slides-document'

const samplePath = join(import.meta.dir, '../../public/samples/sample.pptx')

describe('slides-document', () => {
  test('parse multi-slide pptx bundle', async () => {
    const slides = await loadSlides()
    const bytes = readFileSync(samplePath)
    const result = parsePresentationBytes(slides, bytes)
    expect(result.bundle.slides?.length).toBe(3)
    expect(result.htmlBySlide.length).toBe(3)
    const slide0 = blocksForSlide(result.bundle, 0)
    expect(slide0.length).toBeGreaterThan(0)
  })
})