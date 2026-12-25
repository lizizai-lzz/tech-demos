import { strokesAt, type Page, type Stroke } from 'lekhak-gpt'

const STROKE_HUES = [
  '#1b1b1f',
  '#c2410c',
  '#15803d',
  '#1d4ed8',
  '#7c3aed',
  '#be185d',
  '#0f766e',
  '#a16207',
]

export function strokeColor(index: number, colorize: boolean): string {
  if (!colorize) return '#1b1b1f'
  return STROKE_HUES[index % STROKE_HUES.length]!
}

export function drawPage(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  page: Page,
  tMs: number,
  options: {
    colorizeStrokes?: boolean
    showStrokeOrder?: boolean
  } = {},
) {
  const { colorizeStrokes = false, showStrokeOrder = false } = options
  const pad = page.xHeight
  const scale = Math.min(
    canvasW / (page.width + 2 * pad),
    canvasH / (page.height + 2 * pad),
  )
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvasW, canvasH)
  ctx.setTransform(scale, 0, 0, scale, pad * scale, pad * scale)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const visible = strokesAt(page, tMs)
  visible.forEach((stroke, strokeIndex) => {
    const color = strokeColor(strokeIndex, colorizeStrokes)
    ctx.strokeStyle = color
    ctx.fillStyle = color
    drawStroke(ctx, stroke)
    if (showStrokeOrder && stroke.points.length > 0) {
      const [x, y] = stroke.points[0]!
      ctx.font = `${Math.max(8, page.xHeight * 0.35)}px sans-serif`
      ctx.fillStyle = color
      ctx.fillText(String(strokeIndex + 1), x + page.xHeight * 0.15, y - page.xHeight * 0.1)
    }
  })
}

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke) {
  for (let i = 1; i < s.points.length; i++) {
    ctx.lineWidth = (s.widths[i - 1]! + s.widths[i]!) / 2
    ctx.beginPath()
    ctx.moveTo(s.points[i - 1]![0], s.points[i - 1]![1])
    ctx.lineTo(s.points[i]![0], s.points[i]![1])
    ctx.stroke()
  }
  if (s.points.length === 1) {
    const p = s.points[0]!
    const w = s.widths[0] ?? 1
    ctx.beginPath()
    ctx.arc(p[0], p[1], w / 2, 0, 2 * Math.PI)
    ctx.fill()
  }
}