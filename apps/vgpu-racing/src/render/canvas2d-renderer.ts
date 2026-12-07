import { createDefaultTrack } from '../physics/track'
import type { CarDef, RaceConfig, RaceSnapshot } from '../physics/types'
import { CAR_LEN, CAR_W } from '../physics/simulate'
import type { RendererBackend } from './types'

export function createCanvas2DRenderer(
  canvas: HTMLCanvasElement,
): RendererBackend {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建 2D 上下文')
  const config: RaceConfig = createDefaultTrack()
  let defs: CarDef[] = []

  const resize = () => {
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio ?? 1, 2)
    canvas.width = Math.floor(rect.width * dpr)
    canvas.height = Math.floor(rect.height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const draw = (snap: RaceSnapshot, carDefs: CarDef[]) => {
    defs = carDefs
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const bounds = trackViewBounds(config)
    ctx.fillStyle = '#1a4d22'
    ctx.fillRect(0, 0, w, h)

    ctx.save()
    ctx.translate(w * 0.5, h * 0.5)
    const scale = Math.min(w / (bounds.maxX - bounds.minX), h / (bounds.maxY - bounds.minY)) * 0.92
    ctx.scale(scale, scale)
    ctx.translate(-(bounds.minX + bounds.maxX) / 2, -(bounds.minY + bounds.maxY) / 2)

    drawTrack(ctx, config)
    snap.cars.forEach((car, i) => {
      const def = defs[i]
      if (!def) return
      drawCar(ctx, car.x, car.y, car.angle, def.color)
    })
    ctx.restore()
  }

  resize()
  return {
    kind: 'canvas2d',
    label: 'Canvas2D 后备',
    resize,
    render(snap, carDefs) {
      draw(snap, carDefs)
    },
    dispose() {},
  }
}

function trackViewBounds(config: RaceConfig) {
  const pts = config.centerline.map((p) => ({
    x: p.x + config.worldOffset.x,
    y: p.y + config.worldOffset.y,
  }))
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity
  const pad = config.trackWidth
  for (const p of pts) {
    minX = Math.min(minX, p.x - pad)
    maxX = Math.max(maxX, p.x + pad)
    minY = Math.min(minY, p.y - pad)
    maxY = Math.max(maxY, p.y + pad)
  }
  return { minX, maxX, minY, maxY }
}

function drawTrack(ctx: CanvasRenderingContext2D, config: RaceConfig) {
  const line = config.centerline
  const w = config.trackWidth
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#4a4f54'
  ctx.lineWidth = w
  ctx.beginPath()
  const start = worldPt(line[0]!, config)
  ctx.moveTo(start.x, start.y)
  for (let i = 1; i < line.length; i++) {
    const p = worldPt(line[i]!, config)
    ctx.lineTo(p.x, p.y)
  }
  ctx.closePath()
  ctx.stroke()
  ctx.strokeStyle = '#dfe2e6'
  ctx.lineWidth = 2
  ctx.stroke()
}

function worldPt(local: { x: number; y: number }, config: RaceConfig) {
  return { x: local.x + config.worldOffset.x, y: local.y + config.worldOffset.y }
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  color: [number, number, number],
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = `rgb(${color[0] * 255}, ${color[1] * 255}, ${color[2] * 255})`
  ctx.fillRect(-CAR_LEN / 2, -CAR_W / 2, CAR_LEN, CAR_W)
  ctx.fillStyle = '#111'
  ctx.fillRect(CAR_LEN / 2 - 4, -3, 6, 6)
  ctx.restore()
}