import type { Stroke } from 'sketch-svg-match'

/** 示例笔迹坐标空间为 0–100，与上游测试一致。 */
function line(a: [number, number], b: [number, number]): Stroke {
  return { points: [{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }] }
}

function circle(cx: number, cy: number, r: number, segments = 24): Stroke {
  const points = []
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2
    points.push({ x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r })
  }
  return { points }
}

export type SampleId = 'heart' | 'house' | 'arrow' | 'plus' | 'magnifier'

export const SAMPLE_LABELS: Record<SampleId, string> = {
  heart: '爱心',
  house: '房子',
  arrow: '箭头',
  plus: '加号',
  magnifier: '放大镜',
}

export const SAMPLE_STROKES: Record<SampleId, Stroke[]> = {
  plus: [
    line([50, 12], [50, 88]),
    line([14, 50], [86, 50]),
  ],
  arrow: [
    line([14, 50], [72, 50]),
    line([56, 34], [72, 50]),
    line([56, 66], [72, 50]),
  ],
  heart: [
    {
      points: [
        { x: 50, y: 78 },
        { x: 22, y: 42 },
        { x: 28, y: 22 },
        { x: 50, y: 38 },
        { x: 72, y: 22 },
        { x: 78, y: 42 },
        { x: 50, y: 78 },
      ],
    },
  ],
  house: [
    line([50, 14], [86, 48]),
    line([86, 48], [14, 48]),
    line([14, 48], [50, 14]),
    line([24, 48], [24, 86]),
    line([24, 86], [76, 86]),
    line([76, 86], [76, 48]),
  ],
  magnifier: [
    circle(42, 42, 26),
    line([60, 60], [88, 88]),
  ],
}

/** 测试用：程序生成的加号与圆。 */
export const TEST_PLUS_STROKES: Stroke[] = SAMPLE_STROKES.plus
export const TEST_CIRCLE_STROKE: Stroke[] = [circle(50, 50, 35)]