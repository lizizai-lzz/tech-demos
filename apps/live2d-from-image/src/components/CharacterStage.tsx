import { useEffect, useRef } from 'react'
import { CANVAS_H, CANVAS_W } from '@/lib/alignment'
import { renderCharacter, type RenderOptions } from '@/lib/renderCharacter'
import { cn } from '@/lib/utils'

type Props = {
  options: RenderOptions
  className?: string
  scale?: number
}

export function CharacterStage({ options, className, scale = 1 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    renderCharacter(ctx, options)
  }, [options])

  return (
    <canvas
      ref={ref}
      width={CANVAS_W}
      height={CANVAS_H}
      className={cn('preview-stage max-w-full rounded-lg ring-1 ring-border', className)}
      style={{
        width: CANVAS_W * scale,
        height: CANVAS_H * scale,
      }}
    />
  )
}