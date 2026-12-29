import { describe, expect, test } from 'bun:test'
import {
  animationMsFromElapsed,
  msFromProgress,
  progressFromMs,
} from './playback'

describe('playback 时间换算', () => {
  test('进度与毫秒互逆', () => {
    expect(msFromProgress(0, 4000)).toBe(0)
    expect(msFromProgress(0.5, 4000)).toBe(2000)
    expect(msFromProgress(1, 4000)).toBe(4000)
    expect(progressFromMs(2000, 4000)).toBe(0.5)
  })

  test('速度倍率叠在暂停位置之后', () => {
    expect(animationMsFromElapsed(1000, 2, 500)).toBe(2500)
    expect(animationMsFromElapsed(0, 4, 1200)).toBe(1200)
  })
})