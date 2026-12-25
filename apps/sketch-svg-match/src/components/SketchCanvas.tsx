import { useCallback, useEffect, useRef, useState } from 'react'
import type { Stroke, StrokePoint } from 'sketch-svg-match'
import { Button } from '@/components/ui/button'

const CANVAS_SIZE = 320

export interface SketchCanvasProps {
  strokes: Stroke[]
  onChange: (strokes: Stroke[]) => void
}

export function SketchCanvas({ strokes, onChange }: SketchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawing, setDrawing] = useState(false)
  const currentPoints = useRef<StrokePoint[]>([])

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas)
      return
    const ctx = canvas.getContext('2d')
    if (!ctx)
      return
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    ctx.fillStyle = '#fafafa'
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const all = [...strokes]
    if (currentPoints.current.length > 0)
      all.push({ points: [...currentPoints.current] })

    for (const stroke of all) {
      const pts = stroke.points
      if (pts.length < 2)
        continue
      ctx.beginPath()
      const scale = CANVAS_SIZE / 100
      ctx.moveTo(pts[0].x * scale, pts[0].y * scale)
      for (let i = 1; i < pts.length; i++)
        ctx.lineTo(pts[i].x * scale, pts[i].y * scale)
      ctx.stroke()
    }
  }, [strokes])

  useEffect(() => {
    redraw()
  }, [redraw])

  const toLogical = useCallback((clientX: number, clientY: number): StrokePoint => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * 100
    const y = ((clientY - rect.top) / rect.height) * 100
    return {
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    }
  }, [])

  const pointerDown = useCallback((e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrawing(true)
    currentPoints.current = [toLogical(e.clientX, e.clientY)]
    redraw()
  }, [redraw, toLogical])

  const pointerMove = useCallback((e: React.PointerEvent) => {
    if (!drawing)
      return
    currentPoints.current.push(toLogical(e.clientX, e.clientY))
    redraw()
  }, [drawing, redraw, toLogical])

  const pointerUp = useCallback((e: React.PointerEvent) => {
    if (!drawing)
      return
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    catch { /* already released */ }
    setDrawing(false)
    if (currentPoints.current.length >= 2)
      onChange([...strokes, { points: [...currentPoints.current] }])
    currentPoints.current = []
    redraw()
  }, [drawing, onChange, redraw, strokes])

  const undo = () => {
    if (strokes.length === 0)
      return
    onChange(strokes.slice(0, -1))
  }

  const clear = () => {
    onChange([])
  }

  return (
    <div className="flex flex-col gap-3">
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="touch-none w-full max-w-[320px] cursor-crosshair rounded-lg border border-border shadow-sm"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerLeave={pointerUp}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={undo} disabled={strokes.length === 0}>
          撤销一笔
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={clear} disabled={strokes.length === 0}>
          清空
        </Button>
      </div>
    </div>
  )
}