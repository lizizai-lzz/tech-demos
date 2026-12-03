import { describe, expect, it } from 'bun:test'
import { normalizedXyxyToPixelRect } from './bbox'

describe('0–999 xyxy 换算', () => {
  it('全画布框', () => {
    const r = normalizedXyxyToPixelRect([0, 0, 999, 999], 480, 360)
    expect(r.x).toBeCloseTo(0, 5)
    expect(r.y).toBeCloseTo(0, 5)
    expect(r.width).toBeCloseTo(480, 1)
    expect(r.height).toBeCloseTo(360, 1)
  })

  it('中心小块', () => {
    const r = normalizedXyxyToPixelRect([250, 250, 750, 750], 1000, 1000)
    expect(r.x).toBeCloseTo(250.25, 2)
    expect(r.y).toBeCloseTo(250.25, 2)
    expect(r.width).toBeCloseTo(500.5, 1)
    expect(r.height).toBeCloseTo(500.5, 1)
  })

  it('宽高非 1:1 画布', () => {
    const r = normalizedXyxyToPixelRect([100, 200, 300, 400], 480, 240)
    expect(r.x).toBeCloseTo((100 / 999) * 480, 3)
    expect(r.y).toBeCloseTo((200 / 999) * 240, 3)
    expect(r.width).toBeCloseTo(((300 - 100) / 999) * 480, 2)
    expect(r.height).toBeCloseTo(((400 - 200) / 999) * 240, 2)
  })
})