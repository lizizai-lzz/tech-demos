import { useEffect, useRef } from 'react'
import type { RasterBitmap } from '../../vendor/sketch-svg-match/types.ts'
import { paintBitmap } from '@/lib/raster-preview'

interface BitmapPreviewProps {
  bitmap: RasterBitmap | null
  label: string
  size?: number
}

export function BitmapPreview({ bitmap, label, size = 128 }: BitmapPreviewProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !bitmap)
      return
    const ctx = canvas.getContext('2d')
    if (!ctx)
      return
    paintBitmap(ctx, bitmap, size)
  }, [bitmap, size])

  return (
    <div className="flex flex-col items-center gap-2">
      <canvas
        ref={ref}
        width={size}
        height={size}
        className="rounded-md border border-border bg-muted/30"
        aria-label={label}
      />
      <span className="text-muted-foreground text-xs">{label}</span>
    </div>
  )
}