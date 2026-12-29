import { describe, expect, it } from 'bun:test'
import { PNG } from 'pngjs'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  buffersClose,
  compositeLayers,
  createEmptyBuffer,
} from './composite'

const publicRoot = path.join(import.meta.dir, '../../public/samples')

function loadPngRgba(filePath: string): { data: Uint8ClampedArray; width: number; height: number } {
  const png = PNG.sync.read(readFileSync(filePath))
  return {
    data: new Uint8ClampedArray(png.data.buffer, png.data.byteOffset, png.data.length),
    width: png.width,
    height: png.height,
  }
}

describe('alpha 合成', () => {
  it('全开图层叠回应接近原图（像素容差）', () => {
    const designDir = path.join(publicRoot, 'design-poster')
    const original = loadPngRgba(path.join(designDir, 'original.png'))
    const layerFiles = ['01-background.png', '02-ornaments.png', '03-title.png', '04-subject.png']
    const layers = layerFiles.map((f) => loadPngRgba(path.join(designDir, f)).data)
    const composited = compositeLayers(layers, original.width, original.height)
    expect(buffersClose(composited, original.data, 3)).toBe(true)
  })

  it('角色样张全开叠回接近原图', () => {
    const charDir = path.join(publicRoot, 'character-rig')
    const original = loadPngRgba(path.join(charDir, 'original.png'))
    const manifest = JSON.parse(
      readFileSync(path.join(charDir, 'manifest.json'), 'utf8'),
    ) as { layers: { file: string }[] }
    const layers = manifest.layers.map((l) => loadPngRgba(path.join(charDir, l.file)).data)
    const composited = compositeLayers(layers, original.width, original.height)
    expect(buffersClose(composited, original.data, 3)).toBe(true)
  })
})

describe('合成空缓冲', () => {
  it('无图层时得到全透明', () => {
    const w = 4
    const h = 4
    const out = compositeLayers([], w, h)
    expect(out).toEqual(createEmptyBuffer(w, h))
  })
})