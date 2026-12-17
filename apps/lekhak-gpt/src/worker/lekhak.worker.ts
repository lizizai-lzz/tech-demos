import { loadWriter, type Hand, type Page } from 'lekhak-gpt'

export type WorkerInitMessage = { type: 'init'; useGpu: boolean }
export type WorkerWriteMessage = {
  type: 'write'
  text: string
  fontBytes: ArrayBuffer
  size: number
  hand: Hand
  tries: number
  seed: number
}
export type WorkerLoadFontMessage = {
  type: 'loadFont'
  fontBytes: ArrayBuffer
}

export type WorkerInbound =
  | WorkerInitMessage
  | WorkerWriteMessage
  | WorkerLoadFontMessage

export type WorkerOutbound =
  | { type: 'ready'; engine: string }
  | { type: 'writeDone'; page: Page; ms: number; engine: string; strokeCount: number }
  | { type: 'error'; message: string }

function publicUrl(relative: string): string {
  const base = import.meta.env.BASE_URL || '/'
  const path = `${base}${relative}`.replace(/\/{2,}/g, '/')
  return new URL(path, self.location.origin).href
}

let writerPromise: ReturnType<typeof loadWriter> | null = null
let fontPtr: Awaited<ReturnType<Awaited<ReturnType<typeof loadWriter>>['loadFont']>> | null =
  null

async function getWriter(useGpu: boolean) {
  if (!writerPromise) {
    writerPromise = loadWriter({
      wasm: publicUrl('lekhak-gpt/lekhak-gpt.wasm'),
      meta: publicUrl('lekhak-gpt/model/meta.json'),
      weights: publicUrl('lekhak-gpt/model/model-f16.safetensors'),
      gpu: useGpu,
    })
  }
  return writerPromise
}

self.onmessage = async (ev: MessageEvent<WorkerInbound>) => {
  const data = ev.data
  try {
    if (data.type === 'init') {
      const writer = await getWriter(data.useGpu)
      self.postMessage({ type: 'ready', engine: writer.engine } satisfies WorkerOutbound)
      return
    }

    const writer = await getWriter(true)

    if (data.type === 'loadFont') {
      fontPtr?.free()
      fontPtr = writer.loadFont(data.fontBytes)
      return
    }

    if (data.type === 'write') {
      fontPtr?.free()
      fontPtr = writer.loadFont(data.fontBytes)
      const t0 = performance.now()
      const page = await writer.write(data.text, {
        font: fontPtr,
        size: data.size,
        hand: data.hand,
        tries: data.tries,
        seed: data.seed,
      })
      const ms = performance.now() - t0
      self.postMessage({
        type: 'writeDone',
        page,
        ms,
        engine: writer.engine,
        strokeCount: page.strokes.length,
      } satisfies WorkerOutbound)
    }
  } catch (e) {
    self.postMessage({
      type: 'error',
      message: e instanceof Error ? e.message : String(e),
    } satisfies WorkerOutbound)
  }
}