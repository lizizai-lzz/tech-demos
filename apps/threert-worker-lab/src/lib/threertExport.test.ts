import { describe, expect, test } from 'bun:test'
import { encodePNG, resolvePreset } from '@threert/scene'
import {
  buildPagesGlb,
  rendererExposureForPreset,
  resolvePresetForExport,
} from './threertExport'

describe('threertExport helpers', () => {
  test('resolvePreset 返回 cinematic / preview 预设对象', () => {
    const cinematic = resolvePresetForExport('cinematic')
    const preview = resolvePresetForExport('preview')
    expect(cinematic.name).toBe('cinematic')
    expect(preview.name).toBe('preview')
    expect(resolvePreset('cinematic').post).toBeDefined()
  })

  test('rendererExposureForPreset 区分 cinematic 与 preview', () => {
    expect(rendererExposureForPreset('cinematic')).toBeGreaterThan(
      rendererExposureForPreset('preview'),
    )
  })

  test('packGLB 封装产生非空 GLB 二进制', () => {
    const count = 4
    const matrices = new Float32Array(count * 16)
    for (let i = 0; i < count; i++) {
      const o = i * 16
      matrices[o] = 1
      matrices[o + 5] = 1
      matrices[o + 10] = 1
      matrices[o + 12] = i * 0.1
      matrices[o + 15] = 1
    }
    const glb = buildPagesGlb(matrices, count, 'test')
    expect(glb.byteLength).toBeGreaterThan(64)
    expect(glb[0]).toBe(0x67) // 'g' glTF magic
    expect(glb[1]).toBe(0x6c) // 'l'
  })

  test('encodePNG 生成有效 PNG 签名', () => {
    const w = 2
    const h = 2
    const rgba = new Uint8Array(w * h * 4)
    rgba.fill(255)
    const png = encodePNG(w, h, rgba)
    expect(png[0]).toBe(137)
    expect(png[1]).toBe(80)
    expect(png[2]).toBe(78)
    expect(png[3]).toBe(71)
  })
})