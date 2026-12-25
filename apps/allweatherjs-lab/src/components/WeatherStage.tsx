import { useEffect, useRef, useState } from 'react'
import {
  createValleyStation,
  type ValleyStationApi,
} from '@/weather-station/valleyStation.js'

export type HudState = {
  season: string
  preset: string
  frozen: boolean
  playing: boolean
  rate: number
  soundOn: boolean
  quality: string
  stormActive: boolean
  stormProgress: number
  stormRemaining: number
  hour: number
  wind: string
  clouds: number
  speed: number
  rain: number
  fog: number
  night: boolean
}

type StationApi = ValleyStationApi

type Props = {
  onHud: (hud: HudState) => void
  onReady: (api: StationApi) => void
  onError: (message: string) => void
}

export function WeatherStage({ onHud, onReady, onError }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const apiRef = useRef<StationApi | null>(null)
  const dragRef = useRef<{ x: number; y: number } | undefined>(undefined)
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let disposed = false
    setBusy(true)

    createValleyStation(canvas, {
      onHud: (patch: Record<string, unknown>) => onHud(patch as HudState),
    })
      .then((api: ValleyStationApi | null) => {
        if (disposed || !api) return
        apiRef.current = api
        onReady(api)
        setBusy(false)
      })
      .catch((err: Error) => {
        console.error(err)
        onError(err.message ?? '无法启动天气渲染器')
        setBusy(false)
      })

    const onResize = () => {
      /* valley station listens on window internally */
    }
    window.addEventListener('resize', onResize)

    return () => {
      disposed = true
      apiRef.current?.dispose()
      apiRef.current = null
      window.removeEventListener('resize', onResize)
    }
  }, [onError, onHud, onReady])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full touch-none bg-[#263a62]"
      aria-label="山谷程序化天气场景。拖动环顾四周。"
      tabIndex={0}
      aria-busy={busy}
      onPointerDown={(e) => {
        if (!e.isPrimary) return
        canvasRef.current?.setPointerCapture(e.pointerId)
        dragRef.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerMove={(e) => {
        const drag = dragRef.current
        const canvas = canvasRef.current
        if (!drag || !canvas?.hasPointerCapture(e.pointerId) || !apiRef.current) return
        const gain = 1.48 / innerHeight
        apiRef.current.look(gain * (e.clientX - drag.x), gain * (e.clientY - drag.y))
        drag.x = e.clientX
        drag.y = e.clientY
      }}
      onLostPointerCapture={() => {
        dragRef.current = undefined
      }}
    />
  )
}