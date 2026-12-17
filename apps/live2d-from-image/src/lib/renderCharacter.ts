import {
  CANVAS_H,
  CANVAS_W,
  computeAlignmentOffsets,
  findOverlapCells,
  layerRects,
} from '@/lib/alignment'
import type { PhysicsBundle } from '@/lib/physics'
import { CHARACTER_LAYERS, footprintsForAlignment, type LayerId } from '@/lib/character/layers'
import {
  clearStage,
  drawHeadTransform,
  drawLayer,
  HEAD_LAYER_IDS,
  type DrawParams,
} from '@/lib/character/draw'
import type { Live2DParams } from '@/lib/params'

export type RenderOptions = {
  params: Live2DParams
  physics: PhysicsBundle
  aligned: boolean
  visibility: Partial<Record<LayerId, boolean>>
  opacity: Partial<Record<LayerId, number>>
  highlightLayer?: LayerId | null
  faceInpaintIncomplete?: boolean
  overlapHighlight?: boolean
}

function layerDrawOffsets(aligned: boolean): Partial<Record<LayerId, { x: number; y: number }>> {
  const footprints = footprintsForAlignment()
  const fix = aligned ? computeAlignmentOffsets(footprints) : {}
  const offsets: Partial<Record<LayerId, { x: number; y: number }>> = {}
  for (const layer of CHARACTER_LAYERS) {
    const f = layer.footprint
    const correction = fix[layer.id] ?? { x: 0, y: 0 }
    offsets[layer.id] = {
      x: f.misalignX + correction.x,
      y: f.misalignY + correction.y,
    }
  }
  return offsets
}

export function buildDrawParams(
  params: Live2DParams,
  physics: PhysicsBundle,
  extra: Pick<
    DrawParams,
    'faceInpaintIncomplete' | 'layerOffsets' | 'highlightLayer' | 'globalAlpha'
  > & { showMouthOpen?: boolean },
): DrawParams {
  return {
    angleX: params.ParamAngleX,
    angleY: params.ParamAngleY,
    angleZ: params.ParamAngleZ,
    bodyAngleZ: params.ParamBodyAngleZ + physics.body.current,
    eyeLOpen: params.ParamEyeLOpen,
    eyeROpen: params.ParamEyeROpen,
    mouthOpenY: params.ParamMouthOpenY,
    hairBackLag: physics.hairBack.position,
    hairFrontLag: physics.hairFront.position,
    ahogeLag: physics.ahoge.position,
    showMouthOpen: extra.showMouthOpen ?? params.ParamMouthOpenY > 0.35,
    faceInpaintIncomplete: extra.faceInpaintIncomplete,
    layerOffsets: extra.layerOffsets,
    highlightLayer: extra.highlightLayer,
    globalAlpha: extra.globalAlpha,
  }
}

export function renderCharacter(ctx: CanvasRenderingContext2D, options: RenderOptions) {
  const {
    params,
    physics,
    aligned,
    visibility,
    opacity,
    highlightLayer,
    faceInpaintIncomplete,
    overlapHighlight,
  } = options

  clearStage(ctx)
  const offsets = layerDrawOffsets(aligned)
  const sorted = [...CHARACTER_LAYERS].sort((a, b) => a.z - b.z)

  const drawOne = (id: LayerId) => {
    if (visibility[id] === false) return
    const dp = buildDrawParams(params, physics, {
      faceInpaintIncomplete,
      layerOffsets: offsets,
      highlightLayer,
      globalAlpha: opacity[id] ?? 1,
    })
    drawLayer(ctx, id, dp)
  }

  const headIds = new Set<LayerId>(HEAD_LAYER_IDS)
  let headDone = false

  for (const layer of sorted) {
    if (headIds.has(layer.id)) {
      if (!headDone) {
        drawHeadTransform(
          ctx,
          buildDrawParams(params, physics, {
            faceInpaintIncomplete,
            layerOffsets: offsets,
            highlightLayer,
          }),
          () => {
            for (const l of sorted) {
              if (headIds.has(l.id)) drawOne(l.id)
            }
          },
        )
        headDone = true
      }
      continue
    }
    drawOne(layer.id)
  }

  if (overlapHighlight) {
    const fps = footprintsForAlignment()
    const fix = aligned ? computeAlignmentOffsets(fps) : {}
    const rects = layerRects(fps, fix)
    const gw = 48
    const gh = 72
    const cells = findOverlapCells(rects, gw, gh)
    ctx.save()
    ctx.fillStyle = 'rgba(255, 60, 100, 0.35)'
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        if (!cells[gy * gw + gx]) continue
        ctx.fillRect((gx / gw) * CANVAS_W, (gy / gh) * CANVAS_H, CANVAS_W / gw, CANVAS_H / gh)
      }
    }
    ctx.restore()
  }
}