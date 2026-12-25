import { useEffect, useRef } from 'react'
import { CANVAS_H, CANVAS_W } from '@/lib/alignment'
import { clearStage, drawLayer } from '@/lib/character/draw'
import type { LayerId } from '@/lib/character/layers'
import { buildDrawParams } from '@/lib/renderCharacter'
import { DEFAULT_PARAMS } from '@/lib/params'
import { createPhysics } from '@/lib/physics'

const staticPhysics = createPhysics()

type Props = { layerId: LayerId }

export function LayerThumb({ layerId }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    clearStage(ctx)
    const dp = buildDrawParams(DEFAULT_PARAMS, staticPhysics, {
      layerOffsets: {},
      globalAlpha: 1,
    })
    drawLayer(ctx, layerId, dp)
  }, [layerId])

  return (
    <canvas
      ref={ref}
      width={CANVAS_W}
      height={CANVAS_H}
      className="h-10 w-7 rounded border border-border object-cover object-top"
    />
  )
}