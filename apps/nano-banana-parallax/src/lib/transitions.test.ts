import { describe, expect, it } from "bun:test"
import { isIncomingSceneActive, TRANSITIONS, transitionT } from "./transitions"

describe("转场窗口", () => {
  it("进入幕仅在擦除窗口内/之后激活，窗口前不预激活", () => {
    for (const tr of TRANSITIONS) {
      const justBefore = tr.wipeStart - 0.001
      expect(isIncomingSceneActive(tr.to, justBefore)).toBe(false)
      expect(isIncomingSceneActive(tr.to, tr.wipeStart)).toBe(true)
      expect(isIncomingSceneActive(tr.to, (tr.wipeStart + tr.wipeEnd) / 2)).toBe(true)
      expect(isIncomingSceneActive(tr.to, tr.wipeEnd)).toBe(true)
    }
  })

  it("transitionT 在窗外返回 null", () => {
    const tr = TRANSITIONS[0]
    expect(transitionT(tr.wipeStart - 0.01, tr.wipeStart, tr.wipeEnd)).toBe(null)
    expect(transitionT(tr.wipeStart, tr.wipeStart, tr.wipeEnd)).toBe(0)
    expect(transitionT(tr.wipeEnd, tr.wipeStart, tr.wipeEnd)).toBe(1)
  })
})