import { useEffect, useRef } from 'react'
import type { ThreadMode } from '@/lib/telemetry'

interface SparklineChartProps {
  frame: Float32Array
  sim: Float32Array
  length: number
  markers: { index: number; mode: ThreadMode }[]
  height?: number
}

export function SparklineChart({
  frame,
  sim,
  length,
  markers,
  height = 72,
}: SparklineChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || length < 2) return
    const dpr = window.devicePixelRatio || 1
    const width = canvas.clientWidth
    canvas.width = width * dpr
    canvas.height = height * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    const maxVal = Math.max(
      24,
      ...Array.from(frame.subarray(0, length)),
      ...Array.from(sim.subarray(0, length)),
    )

    const drawLine = (data: Float32Array, color: string) => {
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.beginPath()
      for (let i = 0; i < length; i++) {
        const x = (i / (length - 1)) * width
        const y = height - (data[i] / maxVal) * (height - 6) - 3
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    ctx.setLineDash([4, 4])
    const jankY = height - (20 / maxVal) * (height - 6) - 3
    ctx.beginPath()
    ctx.moveTo(0, jankY)
    ctx.lineTo(width, jankY)
    ctx.stroke()
    ctx.setLineDash([])

    for (const m of markers) {
      const x = (m.index / Math.max(1, length - 1)) * width
      ctx.strokeStyle = m.mode === 'worker' ? '#5eead4' : '#fbbf24'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }

    drawLine(frame, 'rgba(56, 189, 248, 0.95)')
    drawLine(sim, 'rgba(251, 146, 60, 0.95)')
  }, [frame, sim, length, markers, height])

  return (
    <canvas
      ref={canvasRef}
      className="w-full rounded-md bg-black/30"
      style={{ height }}
      aria-label="性能折线图"
    />
  )
}