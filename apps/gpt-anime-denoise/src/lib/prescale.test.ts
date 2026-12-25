import { describe, expect, test } from 'bun:test'
import { prescaleDimensions } from './prescale'

describe('prescaleDimensions', () => {
  test('60% 预缩尺寸可复现', () => {
    expect(prescaleDimensions(1000, 800, 60)).toEqual({ width: 600, height: 480 })
    expect(prescaleDimensions(513, 257, 60)).toEqual({ width: 308, height: 154 })
  })

  test('50% 第二轮参数', () => {
    expect(prescaleDimensions(1024, 768, 50)).toEqual({ width: 512, height: 384 })
  })
})