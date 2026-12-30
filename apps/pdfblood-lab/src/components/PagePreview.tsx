import { useEffect, useRef } from 'react'

export function PagePreview({ bitmap }: { bitmap: ImageBitmap | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !bitmap) return
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0)
  }, [bitmap])

  if (!bitmap) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-sm text-muted-foreground">
        首页校样将显示于此
      </div>
    )
  }

  return (
    <canvas
      ref={canvasRef}
      className="mx-auto max-h-[420px] w-full rounded-lg border border-border bg-[#f8f6f1] object-contain shadow-sm"
      aria-label="PDF 第一页 WASM 校样"
    />
  )
}