import { useEffect, useMemo, useState } from 'react'
import { normalizedXyxyToPixelRect } from '@/lib/bbox'
import type { BboxPreset, SampleManifest } from '@/data/types'
import { assetUrl } from '@/data/samples'
import { useLayerCompositor } from '@/hooks/useLayerCompositor'
import type { LayerDef } from '@/data/types'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type Props = {
  sample: SampleManifest
  orderedLayers: LayerDef[]
  visibility: Record<string, boolean>
  selectedBbox: BboxPreset | null
  compareMix: number | null
  showBboxOverlay: boolean
}

export function CompositorView({
  sample,
  orderedLayers,
  visibility,
  selectedBbox,
  compareMix,
  showBboxOverlay,
}: Props) {
  const { canvasRef, ready, error } = useLayerCompositor(
    sample,
    visibility,
    orderedLayers,
  )
  const [originalUrl] = useState(() => assetUrl(sample.id, sample.original))
  const scale = useMemo(() => {
    const maxW = 520
  const maxH = 480
    return Math.min(1, maxW / sample.width, maxH / sample.height)
  }, [sample.height, sample.width])

  const bboxStyle = useMemo(() => {
    if (!selectedBbox || !showBboxOverlay) return null
    const r = normalizedXyxyToPixelRect(
      selectedBbox.xyxy,
      sample.width,
      sample.height,
    )
    return {
      left: `${(r.x / sample.width) * 100}%`,
      top: `${(r.y / sample.height) * 100}%`,
      width: `${(r.width / sample.width) * 100}%`,
      height: `${(r.height / sample.height) * 100}%`,
    }
  }, [sample.height, sample.width, selectedBbox, showBboxOverlay])

  const allVisible = sample.layers.every((l) => visibility[l.id] !== false)
  const compareActive = compareMix !== null && allVisible

  useEffect(() => {
    if (!compareActive) return
  }, [compareActive, compareMix])

  return (
    <div className="preview-stage relative flex items-center justify-center rounded-xl p-4 ring-1 ring-border/60">
      <div
        className="relative overflow-hidden rounded-lg bg-white shadow-sm"
        style={{
          width: sample.width * scale,
          height: sample.height * scale,
        }}
      >
        <div
          className="relative"
          style={{
            width: sample.width,
            height: sample.height,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <img
            src={originalUrl}
            alt="原图"
            className={cn(
              'pointer-events-none absolute inset-0 h-full w-full object-none',
              compareActive ? 'opacity-100' : 'opacity-0',
            )}
            style={
              compareActive
                ? { clipPath: `inset(0 ${100 - (compareMix ?? 0) * 100}% 0 0)` }
                : undefined
            }
          />
          <canvas
            ref={canvasRef}
            width={sample.width}
            height={sample.height}
            className="block h-full w-full"
            style={
              compareActive
                ? {
                    clipPath: `inset(0 0 0 ${(compareMix ?? 0) * 100}%)`,
                  }
                : undefined
            }
          />
          {showBboxOverlay && sample.bboxes?.map((box) => {
            const r = normalizedXyxyToPixelRect(
              box.xyxy,
              sample.width,
              sample.height,
            )
            const active = selectedBbox?.id === box.id
            return (
              <div
                key={box.id}
                className={cn(
                  'pointer-events-none absolute border-2 border-dashed',
                  active ? 'border-primary bg-primary/10' : 'border-amber-500/80',
                )}
                style={{
                  left: r.x,
                  top: r.y,
                  width: r.width,
                  height: r.height,
                }}
              />
            )
          })}
          {bboxStyle && selectedBbox && (
            <div className="pointer-events-none absolute left-2 top-2">
              <Badge variant="secondary">
                xyxy [{selectedBbox.xyxy.join(', ')}]
              </Badge>
            </div>
          )}
        </div>
      </div>
      <div className="absolute bottom-3 right-3 flex gap-2">
        {!ready && !error && (
          <Badge variant="outline">合成中…</Badge>
        )}
        {error && <Badge variant="destructive">{error}</Badge>}
      </div>
    </div>
  )
}