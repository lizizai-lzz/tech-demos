import { useCallback, useEffect, useRef, useState } from 'react'
import { defaultCarDefs } from '../physics/simulate'
import type { RaceSnapshot } from '../physics/types'
import { createCanvas2DRenderer } from '../render/canvas2d-renderer'
import type { RendererBackend } from '../render/types'
import { createVgpuRenderer, webgpuAvailable } from '../render/vgpu-renderer'
import type { WorkerOut } from '../worker/physics.worker'
import PhysicsWorker from '../worker/physics.worker?worker'
import { usePlayerInput } from '../hooks/usePlayerInput'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const CAR_DEFS = defaultCarDefs()

type Props = {
  onTelemetry: (snap: RaceSnapshot, rendererLabel: string) => void
}

export function RaceCanvas({ onTelemetry }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<RendererBackend | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const snapRef = useRef<RaceSnapshot | null>(null)
  const inputRef = usePlayerInput(true)
  const [rendererLabel, setRendererLabel] = useState('初始化…')
  const [fallbackNote, setFallbackNote] = useState<string | null>(null)

  const telemetry = useCallback(onTelemetry, [onTelemetry])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let raf = 0
    let inputTimer: ReturnType<typeof setInterval> | undefined
    let ro: ResizeObserver | undefined
    let worker: Worker | undefined

    const paint = () => {
      const snap = snapRef.current
      const r = rendererRef.current
      if (snap && r) {
        r.render(snap, CAR_DEFS)
      }
      raf = requestAnimationFrame(paint)
    }

    void (async () => {
      try {
        if (await webgpuAvailable()) {
          rendererRef.current = await createVgpuRenderer(canvas)
          setRendererLabel(rendererRef.current.label)
        } else {
          throw new Error('no webgpu')
        }
      } catch {
        setFallbackNote(
          '当前环境未检测到 WebGPU，已自动使用 Canvas2D 后备渲染（仍可完整试玩与录屏）。',
        )
        rendererRef.current = createCanvas2DRenderer(canvas)
        setRendererLabel(rendererRef.current.label)
      }

      ro = new ResizeObserver(() => rendererRef.current?.resize())
      ro.observe(canvas.parentElement ?? canvas)
      raf = requestAnimationFrame(paint)

      worker = new PhysicsWorker()
      workerRef.current = worker
      worker.onmessage = (ev: MessageEvent<WorkerOut>) => {
        snapRef.current = ev.data.snapshot
        telemetry(ev.data.snapshot, rendererRef.current?.label ?? '')
      }
      worker.postMessage({ type: 'start' })

      inputTimer = setInterval(() => {
        worker?.postMessage({
          type: 'input',
          player: inputRef.current,
        })
      }, 1000 / 60)
    })()

    return () => {
      cancelAnimationFrame(raf)
      if (inputTimer) clearInterval(inputTimer)
      ro?.disconnect()
      worker?.terminate()
      rendererRef.current?.dispose()
      rendererRef.current = null
      workerRef.current = null
    }
  }, [inputRef, telemetry])

  const rematch = () => {
    workerRef.current?.postMessage({ type: 'reset' })
  }

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-xl ring-1 ring-border">
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-2">
        <Badge variant="secondary" className="bg-background/85 backdrop-blur">
          渲染：{rendererLabel}
        </Badge>
        {fallbackNote ? (
          <span className="max-w-xs rounded-lg bg-amber-500/90 px-2 py-1 text-xs text-black">
            {fallbackNote}
          </span>
        ) : null}
      </div>
      <div className="absolute right-3 bottom-3">
        <Button type="button" size="sm" variant="secondary" onClick={rematch}>
          再来一局
        </Button>
      </div>
    </div>
  )
}