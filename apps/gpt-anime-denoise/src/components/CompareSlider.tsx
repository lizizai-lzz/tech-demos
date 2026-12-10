import { useCallback, useRef, useState } from 'react'
import { cn } from 'cn'

export type CompareMode = 'split' | 'before' | 'after'

type Props = {
  beforeUrl: string | null
  afterUrl: string | null
  mode: CompareMode
  className?: string
}

export function CompareSlider({ beforeUrl, afterUrl, mode, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [split, setSplit] = useState(0.5)
  const dragging = useRef(false)

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    dragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    updateSplit(e.clientX)
  }, [])

  const updateSplit = (clientX: number) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setSplit(Math.min(0.98, Math.max(0.02, (clientX - rect.left) / rect.width)))
  }

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging.current) return
    updateSplit(e.clientX)
  }, [])

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    dragging.current = false
    e.currentTarget.releasePointerCapture(e.pointerId)
  }, [])

  if (!beforeUrl) {
    return (
      <div
        className={cn(
          'flex min-h-[280px] items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 text-sm text-muted-foreground',
          className
        )}
      >
        上传图片或载入样张后开始
      </div>
    )
  }

  const showBefore = mode !== 'after'
  const showAfter = mode !== 'before' && afterUrl

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full overflow-hidden rounded-xl bg-muted/30 select-none',
        className
      )}
    >
      {showBefore && (
        <img
          src={beforeUrl}
          alt="去噪前"
          className="block max-h-[min(70vh,640px)] w-full object-contain"
          draggable={false}
        />
      )}
      {showAfter && (
        <img
          src={afterUrl!}
          alt="去噪后"
          className={cn(
            'absolute inset-0 block max-h-[min(70vh,640px)] w-full object-contain',
            mode === 'split' && 'clip-path-[inset(0)]'
          )}
          style={
            mode === 'split'
              ? { clipPath: `inset(0 ${(1 - split) * 100}% 0 0)` }
              : mode === 'after'
                ? { position: 'relative' }
                : { opacity: 0 }
          }
          draggable={false}
        />
      )}
      {mode === 'split' && afterUrl && (
        <>
          <div
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.35)]"
            style={{ left: `${split * 100}%` }}
          />
          <button
            type="button"
            aria-label="拖动对比"
            className="absolute top-1/2 z-10 flex size-9 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-border bg-background shadow-md"
            style={{ left: `${split * 100}%` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          >
            <span className="text-xs text-muted-foreground">⇆</span>
          </button>
          <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/50 px-2 py-0.5 text-xs text-white">
            原图
          </div>
          <div className="pointer-events-none absolute right-2 bottom-2 rounded bg-black/50 px-2 py-0.5 text-xs text-white">
            结果
          </div>
        </>
      )}
    </div>
  )
}