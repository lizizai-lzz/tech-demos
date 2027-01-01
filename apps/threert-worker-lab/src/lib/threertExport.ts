import { encodePNG, packGLB, resolvePreset, type PresetName } from '@threert/scene'
import * as THREE from 'three'

export function rendererExposureForPreset(presetName: PresetName): number {
  return presetName === 'cinematic' ? 1.05 : 0.88
}

export function applyPresetToRenderer(
  renderer: THREE.WebGLRenderer,
  presetName: PresetName,
): ReturnType<typeof resolvePreset> {
  const preset = resolvePreset(presetName)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = rendererExposureForPreset(presetName)
  return preset
}

export function captureRendererRGBA(
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
): Uint8Array {
  const rgba = new Uint8Array(width * height * 4)
  const gl = renderer.getContext()
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
  // WebGL 原点在左下，翻转到 PNG 常用的左上原点
  const row = width * 4
  const flipped = new Uint8Array(rgba.length)
  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * row
    flipped.set(rgba.subarray(srcRow, srcRow + row), y * row)
  }
  return flipped
}

export function exportCanvasPng(
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
): Uint8Array {
  const rgba = captureRendererRGBA(renderer, width, height)
  return encodePNG(width, height, rgba)
}

export function downloadBytes(data: Uint8Array, filename: string, mime: string): void {
  const blob = new Blob([new Uint8Array(data)], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** 将书页实例打包为最小 glTF 2.0（单平面 + TRS 实例） */
export function buildPagesGlb(
  matrices: Float32Array,
  pageCount: number,
  sceneName: string,
): Uint8Array {
  const stride = 16
  const bytes = pageCount * stride * 4
  const bin = new Uint8Array(64 + bytes)

  const json = {
    asset: { version: '2.0', generator: 'threert-worker-lab' },
    scene: 0,
    scenes: [{ name: sceneName, nodes: [0] }],
    nodes: [{ mesh: 0, name: 'PageInstances' }],
    meshes: [
      {
        name: 'PagePlane',
        primitives: [
          {
            attributes: { POSITION: 0 },
            indices: 1,
            mode: 4,
          },
        ],
      },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 4,
        type: 'VEC3',
        max: [0.5, 0.5, 0],
        min: [-0.5, -0.5, 0],
      },
      {
        bufferView: 1,
        componentType: 5123,
        count: 6,
        type: 'SCALAR',
      },
      {
        bufferView: 2,
        componentType: 5126,
        count: pageCount,
        type: 'MAT4',
      },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 48 },
      { buffer: 0, byteOffset: 48, byteLength: 12 },
      { buffer: 0, byteOffset: 64, byteLength: bytes },
    ],
    buffers: [{ byteLength: 64 + bytes }],
    extras: {
      threert: { instancedPages: pageCount },
    },
  }

  // 嵌入单位平面顶点与索引到 bin 头部
  const plane = new Float32Array([
    -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
  ])
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3])
  bin.set(new Uint8Array(plane.buffer), 0)
  bin.set(new Uint8Array(indices.buffer), 48)
  bin.set(new Uint8Array(matrices.buffer, 0, bytes), 64)

  return packGLB(json, bin)
}

export function resolvePresetForExport(name: PresetName) {
  return resolvePreset(name)
}