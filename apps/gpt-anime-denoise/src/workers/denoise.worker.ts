/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web/webgpu'
import { l0Smooth } from '@/lib/l0'
import { prescaleDimensions } from '@/lib/prescale'
import { validateDimensions } from '@/lib/limits'

ort.env.wasm.numThreads = 1

export type InferBackend = 'webgpu' | 'wasm' | 'canvas-fallback'

const MODEL_SHA =
  '80b3a3b92d69ab457220925f5deb5b9c8b113cb41b075603139a4234c912344d'

let session: ort.InferenceSession | null = null
let backend: InferBackend = 'canvas-fallback'
let modelLoaded = false

async function digestBuffer(bytes: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (x) =>
    x.toString(16).padStart(2, '0')
  ).join('')
}

async function loadSession(modelUrl: string): Promise<void> {
  if (session) return
  const res = await fetch(modelUrl)
  if (!res.ok) throw new Error('模型下载失败')
  const bytes = await res.arrayBuffer()
  if ((await digestBuffer(bytes)) !== MODEL_SHA) {
    throw new Error('模型校验失败')
  }
  const canTryWebGpu =
    typeof navigator !== 'undefined' && 'gpu' in navigator
  if (canTryWebGpu) {
    try {
      session = await ort.InferenceSession.create(bytes, {
        executionProviders: ['webgpu'],
        graphOptimizationLevel: 'all',
      })
      backend = 'webgpu'
      modelLoaded = true
      return
    } catch {
      // fall through to WASM
    }
  }
  session = await ort.InferenceSession.create(bytes, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  })
  backend = 'wasm'
  modelLoaded = true
}

function canvasUpscale(
  imageData: ImageData,
  targetW: number,
  targetH: number,
  downPercent: number
): Float32Array {
  const { width: sw, height: sh } = prescaleDimensions(
    targetW,
    targetH,
    downPercent
  )
  const small = new OffscreenCanvas(sw, sh)
  const sctx = small.getContext('2d')!
  const full = new OffscreenCanvas(targetW, targetH)
  const fctx = full.getContext('2d')!
  fctx.putImageData(imageData, 0, 0)
  sctx.drawImage(full, 0, 0, sw, sh)
  const up = new OffscreenCanvas(targetW, targetH)
  const uctx = up.getContext('2d')!
  uctx.imageSmoothingEnabled = true
  uctx.imageSmoothingQuality = 'high'
  uctx.drawImage(small, 0, 0, targetW, targetH)
  const out = uctx.getImageData(0, 0, targetW, targetH)
  const rgb = new Float32Array(targetW * targetH * 3)
  for (let i = 0; i < targetW * targetH; i++) {
    rgb[i * 3] = out.data[i * 4] / 255
    rgb[i * 3 + 1] = out.data[i * 4 + 1] / 255
    rgb[i * 3 + 2] = out.data[i * 4 + 2] / 255
  }
  backend = 'canvas-fallback'
  modelLoaded = false
  return rgb
}

async function esrganUpscale(
  imageData: ImageData,
  targetW: number,
  targetH: number,
  downPercent: number,
  onStage: (s: string) => void
): Promise<Float32Array> {
  if (!session) throw new Error('未加载模型')
  const { width: sw, height: sh } = prescaleDimensions(
    targetW,
    targetH,
    downPercent
  )
  const full = new OffscreenCanvas(targetW, targetH)
  const fctx = full.getContext('2d')!
  fctx.putImageData(imageData, 0, 0)
  const small = new OffscreenCanvas(sw, sh)
  const sg = small.getContext('2d')!
  sg.drawImage(full, 0, 0, sw, sh)
  const input = sg.getImageData(0, 0, sw, sh).data
  const rgb = new Float32Array(targetW * targetH * 3)
  const tile = 128
  const halo = 96
  const total = Math.ceil(sw / tile) * Math.ceil(sh / tile)
  let done = 0

  for (let y = 0; y < sh; y += tile)
    for (let x = 0; x < sw; x += tile) {
      onStage(`超分 ${++done}/${total}`)
      const x0 = Math.max(0, x - halo)
      const y0 = Math.max(0, y - halo)
      const x1 = Math.min(sw, x + tile + halo)
      const y1 = Math.min(sh, y + tile + halo)
      const tw = x1 - x0
      const th = y1 - y0
      const n = tw * th
      const a = new Float32Array(n * 3)
      for (let j = 0; j < th; j++)
        for (let i = 0; i < tw; i++)
          for (let c = 0; c < 3; c++)
            a[c * n + j * tw + i] =
              input[((j + y0) * sw + (i + x0)) * 4 + c] / 255

      const tensor = new ort.Tensor('float32', a, [1, 3, th, tw])
      let outputs: ort.InferenceSession.OnnxValueMapType | undefined
      try {
        outputs = await session.run({ input: tensor })
        const out = outputs.output!.data as Float32Array
        const ow = tw * 4
        const oh = th * 4
        const left = Math.round((x * targetW) / sw)
        const right = Math.round((Math.min(sw, x + tile) * targetW) / sw)
        const top = Math.round((y * targetH) / sh)
        const bottom = Math.round((Math.min(sh, y + tile) * targetH) / sh)
        for (let j = top; j < bottom; j++)
          for (let i = left; i < right; i++) {
            const sx = Math.max(
              0,
              Math.min(
                ow - 1,
                ((i + 0.5) * sw * 4) / targetW - 0.5 - x0 * 4
              )
            )
            const sy = Math.max(
              0,
              Math.min(
                oh - 1,
                ((j + 0.5) * sh * 4) / targetH - 0.5 - y0 * 4
              )
            )
            const ix = Math.floor(sx)
            const iy = Math.floor(sy)
            const fx = sx - ix
            const fy = sy - iy
            for (let c = 0; c < 3; c++) {
              const base = c * ow * oh
              const get = (xx: number, yy: number) =>
                Math.max(0, Math.min(1, out[base + yy * ow + xx]))
              rgb[(j * targetW + i) * 3 + c] =
                (get(ix, iy) * (1 - fx) + get(Math.min(ix + 1, ow - 1), iy) * fx) *
                  (1 - fy) +
                (get(ix, Math.min(iy + 1, oh - 1)) * (1 - fx) +
                  get(
                    Math.min(ix + 1, ow - 1),
                    Math.min(iy + 1, oh - 1)
                  ) *
                    fx) *
                  fy
            }
          }
      } finally {
        tensor.dispose()
        if (outputs) Object.values(outputs).forEach((t) => t.dispose())
      }
    }
  return rgb
}

export type WorkerRequest = {
  id: number
  blob: Blob
  downPercent: number
  lam: number
  modelUrl: string
}

export type WorkerResponse =
  | { id: number; stage: string }
  | {
      id: number
      blob: Blob
      backend: InferBackend
      modelLoaded: boolean
      elapsed: number
    }
  | { id: number; error: string }

self.onmessage = async (ev: MessageEvent<WorkerRequest>) => {
  const m = ev.data
  const post = (msg: WorkerResponse) => self.postMessage(msg)
  try {
    const start = performance.now()
    const bitmap = await createImageBitmap(m.blob)
    const w = bitmap.width
    const h = bitmap.height
    try {
      validateDimensions(w, h)
    } catch (e) {
      bitmap.close()
      throw e
    }
    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    const imageData = ctx.getImageData(0, 0, w, h)

    post({ id: m.id, stage: '加载模型…' })
    let rgb: Float32Array
    try {
      await loadSession(m.modelUrl)
      rgb = await esrganUpscale(imageData, w, h, m.downPercent, (s) =>
        post({ id: m.id, stage: s })
      )
    } catch {
      post({ id: m.id, stage: 'ESRGAN 不可用，使用 Canvas 后备…' })
      rgb = canvasUpscale(imageData, w, h, m.downPercent)
    }

    if (m.lam > 0) {
      post({ id: m.id, stage: 'L0 平滑…' })
      rgb = await l0Smooth(rgb, w, h, m.lam, () => {}, (p) =>
        post({ id: m.id, stage: `L0 ${Math.round(p * 100)}%` })
      )
    }

    for (let i = 0; i < w * h; i++)
      for (let c = 0; c < 3; c++)
        imageData.data[i * 4 + c] = Math.round(
          Math.max(0, Math.min(1, rgb[i * 3 + c])) * 255
        )
    ctx.putImageData(imageData, 0, 0)
    const outBlob = await canvas.convertToBlob({ type: 'image/png' })
    post({
      id: m.id,
      blob: outBlob,
      backend,
      modelLoaded,
      elapsed: (performance.now() - start) / 1000,
    })
  } catch (e) {
    post({
      id: m.id,
      error: e instanceof Error ? e.message : String(e),
    })
  }
}