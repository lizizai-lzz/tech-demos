import { CANVAS_H, CANVAS_W } from '@/lib/alignment'
import { HEAD_PIVOT, type LayerId } from '@/lib/character/layers'

export type DrawParams = {
  angleX: number
  angleY: number
  angleZ: number
  bodyAngleZ: number
  eyeLOpen: number
  eyeROpen: number
  mouthOpenY: number
  hairBackLag: number
  hairFrontLag: number
  ahogeLag: number
  showMouthOpen: boolean
  /** 脸补全前：额头区域缺一块 */
  faceInpaintIncomplete?: boolean
  layerOffsets?: Partial<Record<LayerId, { x: number; y: number }>>
  highlightLayer?: LayerId | null
  globalAlpha?: number
}

const SKIN = '#fde8dc'
const SKIN_SHADOW = '#f0c9b8'
const HAIR = '#6b4cff'
const HAIR_HI = '#8b74ff'
const EYE = '#2b2348'
const BOW = '#ff6b9d'
const BLUSH = 'rgba(255,120,140,0.45)'

function withOffset(
  ctx: CanvasRenderingContext2D,
  layer: LayerId,
  params: DrawParams,
  fn: () => void,
) {
  const mis = params.layerOffsets?.[layer]
  if (mis) {
    ctx.save()
    ctx.translate(mis.x, mis.y)
    fn()
    ctx.restore()
  } else {
    fn()
  }
}

function parallaxShift(
  baseX: number,
  baseY: number,
  depth: number,
  angleX: number,
  angleY: number,
) {
  return {
    x: baseX + angleX * depth * 0.35,
    y: baseY + angleY * depth * 0.28,
  }
}

export function clearStage(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H)
  g.addColorStop(0, '#f8f7ff')
  g.addColorStop(1, '#ecebff')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
}

function drawHairBack(ctx: CanvasRenderingContext2D, lag: number) {
  ctx.save()
  ctx.translate(HEAD_PIVOT.x, HEAD_PIVOT.y)
  ctx.rotate((lag * Math.PI) / 180)
  ctx.translate(-HEAD_PIVOT.x, -HEAD_PIVOT.y)
  ctx.fillStyle = HAIR
  ctx.beginPath()
  ctx.ellipse(180, 120, 105, 115, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = HAIR_HI
  ctx.beginPath()
  ctx.ellipse(150, 90, 35, 50, -0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawBody(ctx: CanvasRenderingContext2D, bodyAngleZ: number) {
  ctx.save()
  ctx.translate(180, 320)
  ctx.rotate((bodyAngleZ * Math.PI) / 180)
  ctx.translate(-180, -320)
  ctx.fillStyle = '#5ec8e8'
  ctx.beginPath()
  ctx.moveTo(130, 280)
  ctx.lineTo(230, 280)
  ctx.quadraticCurveTo(250, 360, 220, 460)
  ctx.lineTo(140, 460)
  ctx.quadraticCurveTo(110, 360, 130, 280)
  ctx.fill()
  ctx.fillStyle = '#4ab4d4'
  ctx.fillRect(155, 280, 50, 30)
  ctx.restore()
}

function drawNeck(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = SKIN_SHADOW
  ctx.fillRect(158, 210, 44, 48)
}

function drawFace(ctx: CanvasRenderingContext2D, incomplete: boolean) {
  ctx.fillStyle = SKIN
  ctx.beginPath()
  ctx.ellipse(180, 148, 58, 62, 0, 0, Math.PI * 2)
  ctx.fill()
  if (incomplete) {
    ctx.fillStyle = '#f8f7ff'
    ctx.fillRect(118, 88, 124, 38)
  }
}

function drawCheek(ctx: CanvasRenderingContext2D, side: 'L' | 'R') {
  ctx.fillStyle = BLUSH
  const x = side === 'L' ? 142 : 200
  ctx.beginPath()
  ctx.ellipse(x, 172, 14, 8, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawEyeWhite(
  ctx: CanvasRenderingContext2D,
  side: 'L' | 'R',
  open: number,
  angleX: number,
  angleY: number,
) {
  const baseX = side === 'L' ? 154 : 194
  const depth = side === 'L' ? 1.1 : 0.9
  const { x, y } = parallaxShift(baseX, 138, depth, angleX, angleY)
  const h = 18 * open + 2
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.ellipse(x, y, 16, h, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#d8d0e8'
  ctx.lineWidth = 1
  ctx.stroke()
}

function drawPupil(
  ctx: CanvasRenderingContext2D,
  side: 'L' | 'R',
  open: number,
  angleX: number,
  angleY: number,
) {
  if (open < 0.15) return
  const baseX = side === 'L' ? 154 : 194
  const depth = side === 'L' ? 1.25 : 1.05
  const { x, y } = parallaxShift(baseX, 140, depth, angleX, angleY)
  ctx.fillStyle = EYE
  ctx.beginPath()
  ctx.arc(x + angleX * 0.4, y + angleY * 0.3, 5 * open + 1, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(x + 2, y - 3, 2, 0, Math.PI * 2)
  ctx.fill()
}

function drawEyelid(
  ctx: CanvasRenderingContext2D,
  side: 'L' | 'R',
  open: number,
  angleX: number,
  angleY: number,
) {
  const baseX = side === 'L' ? 152 : 192
  const depth = side === 'L' ? 1.15 : 0.95
  const { x, y } = parallaxShift(baseX, 132, depth, angleX, angleY)
  const cover = 1 - open
  if (cover < 0.02) return
  ctx.fillStyle = SKIN
  ctx.beginPath()
  ctx.ellipse(x, y - 8 * cover, 18, 10 + 12 * cover, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#c9a89a'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(x - 16, y - 4)
  ctx.quadraticCurveTo(x, y - 12 - 6 * cover, x + 16, y - 4)
  ctx.stroke()
}

function drawBrow(
  ctx: CanvasRenderingContext2D,
  side: 'L' | 'R',
  angleX: number,
  angleY: number,
) {
  const baseX = side === 'L' ? 148 : 188
  const depth = 1.05
  const { x, y } = parallaxShift(baseX, 118, depth, angleX, angleY)
  ctx.strokeStyle = HAIR
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x + 14, y - 8, x + 28, y - 4)
  ctx.stroke()
}

function drawMouthClosed(ctx: CanvasRenderingContext2D, angleY: number) {
  ctx.strokeStyle = '#c97888'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(162, 194 + angleY * 0.2)
  ctx.quadraticCurveTo(180, 200 + angleY * 0.2, 198, 194 + angleY * 0.2)
  ctx.stroke()
}

function drawMouthOpen(ctx: CanvasRenderingContext2D, open: number, angleY: number) {
  const o = Math.max(0, Math.min(1, open))
  ctx.fillStyle = '#8b3048'
  ctx.beginPath()
  ctx.ellipse(180, 196 + angleY * 0.2, 18, 6 + 14 * o, 0, 0, Math.PI)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillRect(168, 188 + angleY * 0.2, 24, 4 * o)
}

function drawHairFront(ctx: CanvasRenderingContext2D, lag: number) {
  ctx.save()
  ctx.translate(HEAD_PIVOT.x, HEAD_PIVOT.y)
  ctx.rotate((lag * Math.PI) / 180)
  ctx.translate(-HEAD_PIVOT.x, -HEAD_PIVOT.y)
  ctx.fillStyle = HAIR
  ctx.beginPath()
  ctx.moveTo(100, 100)
  ctx.quadraticCurveTo(90, 40, 180, 52)
  ctx.quadraticCurveTo(270, 40, 260, 100)
  ctx.quadraticCurveTo(240, 150, 180, 140)
  ctx.quadraticCurveTo(120, 150, 100, 100)
  ctx.fill()
  ctx.fillStyle = HAIR_HI
  ctx.beginPath()
  ctx.moveTo(120, 95)
  ctx.quadraticCurveTo(140, 60, 165, 75)
  ctx.lineTo(150, 120)
  ctx.fill()
  ctx.restore()
}

function drawAhoge(ctx: CanvasRenderingContext2D, lag: number) {
  ctx.save()
  ctx.translate(HEAD_PIVOT.x, HEAD_PIVOT.y - 20)
  ctx.rotate((lag * 1.4 * Math.PI) / 180)
  ctx.strokeStyle = HAIR
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(8, -28, 20, -38)
  ctx.stroke()
  ctx.restore()
}

function drawBow(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = BOW
  ctx.beginPath()
  ctx.moveTo(180, 238)
  ctx.lineTo(148, 248)
  ctx.lineTo(158, 262)
  ctx.lineTo(148, 272)
  ctx.lineTo(180, 268)
  ctx.lineTo(212, 272)
  ctx.lineTo(202, 262)
  ctx.lineTo(212, 248)
  ctx.closePath()
  ctx.fill()
}

const DRAWERS: Record<
  LayerId,
  (ctx: CanvasRenderingContext2D, p: DrawParams) => void
> = {
  hairBack: (ctx, p) => drawHairBack(ctx, p.hairBackLag),
  body: (ctx, p) => drawBody(ctx, p.bodyAngleZ),
  neck: (ctx) => drawNeck(ctx),
  face: (ctx, p) => drawFace(ctx, !!p.faceInpaintIncomplete),
  cheekL: (ctx) => drawCheek(ctx, 'L'),
  cheekR: (ctx) => drawCheek(ctx, 'R'),
  eyeWhiteL: (ctx, p) =>
    drawEyeWhite(ctx, 'L', p.eyeLOpen, p.angleX, p.angleY),
  eyeWhiteR: (ctx, p) =>
    drawEyeWhite(ctx, 'R', p.eyeROpen, p.angleX, p.angleY),
  pupilL: (ctx, p) => drawPupil(ctx, 'L', p.eyeLOpen, p.angleX, p.angleY),
  pupilR: (ctx, p) => drawPupil(ctx, 'R', p.eyeROpen, p.angleX, p.angleY),
  eyelidL: (ctx, p) =>
    drawEyelid(ctx, 'L', p.eyeLOpen, p.angleX, p.angleY),
  eyelidR: (ctx, p) =>
    drawEyelid(ctx, 'R', p.eyeROpen, p.angleX, p.angleY),
  browL: (ctx, p) => drawBrow(ctx, 'L', p.angleX, p.angleY),
  browR: (ctx, p) => drawBrow(ctx, 'R', p.angleX, p.angleY),
  mouthClosed: (ctx, p) => {
    if (!p.showMouthOpen) drawMouthClosed(ctx, p.angleY)
  },
  mouthOpen: (ctx, p) => {
    if (p.showMouthOpen) drawMouthOpen(ctx, p.mouthOpenY, p.angleY)
  },
  hairFront: (ctx, p) => drawHairFront(ctx, p.hairFrontLag),
  ahoge: (ctx, p) => drawAhoge(ctx, p.ahogeLag),
  bow: (ctx) => drawBow(ctx),
}

export function drawLayer(
  ctx: CanvasRenderingContext2D,
  id: LayerId,
  params: DrawParams,
) {
  const alpha = params.globalAlpha ?? 1
  ctx.save()
  ctx.globalAlpha = alpha
  if (params.highlightLayer === id) {
    ctx.shadowColor = 'rgba(255, 200, 60, 0.9)'
    ctx.shadowBlur = 16
  }
  withOffset(ctx, id, params, () => {
    const mis = params.layerOffsets?.[id]
    if (mis) {
      // misalign from footprint baked in offsets
    }
    DRAWERS[id](ctx, params)
  })
  ctx.restore()
}

export function drawHeadTransform(
  ctx: CanvasRenderingContext2D,
  params: DrawParams,
  inner: () => void,
) {
  ctx.save()
  ctx.translate(HEAD_PIVOT.x, HEAD_PIVOT.y)
  ctx.rotate((params.angleZ * Math.PI) / 180)
  ctx.transform(
    1,
    (params.angleY * Math.PI) / 180 / 12,
    (params.angleX * Math.PI) / 180 / 10,
    1,
    0,
    0,
  )
  ctx.translate(-HEAD_PIVOT.x, -HEAD_PIVOT.y)
  inner()
  ctx.restore()
}

export const HEAD_LAYER_IDS: LayerId[] = [
  'face',
  'cheekL',
  'cheekR',
  'eyeWhiteL',
  'eyeWhiteR',
  'pupilL',
  'pupilR',
  'eyelidL',
  'eyelidR',
  'browL',
  'browR',
  'mouthClosed',
  'mouthOpen',
]