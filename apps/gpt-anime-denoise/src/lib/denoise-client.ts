import type { InferBackend } from '@/workers/denoise.worker'

export type DenoiseResult = {
  blob: Blob
  backend: InferBackend
  modelLoaded: boolean
  elapsed: number
}

let worker: Worker | null = null
let nextId = 1

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(
      new URL('../workers/denoise.worker.ts', import.meta.url),
      { type: 'module' }
    )
  }
  return worker
}

export function runDenoise(
  blob: Blob,
  downPercent: number,
  lam: number,
  onStage: (stage: string) => void
): Promise<DenoiseResult> {
  const id = nextId++
  const modelUrl = new URL('/models/esrgan.onnx', location.href).href
  return new Promise((resolve, reject) => {
    const w = getWorker()
    const handler = (ev: MessageEvent) => {
      const msg = ev.data
      if (msg.id !== id) return
      if ('stage' in msg && !('blob' in msg)) {
        onStage(msg.stage)
        return
      }
      w.removeEventListener('message', handler)
      if ('error' in msg) reject(new Error(msg.error))
      else
        resolve({
          blob: msg.blob,
          backend: msg.backend,
          modelLoaded: msg.modelLoaded,
          elapsed: msg.elapsed,
        })
    }
    w.addEventListener('message', handler)
    w.postMessage({ id, blob, downPercent, lam, modelUrl })
  })
}