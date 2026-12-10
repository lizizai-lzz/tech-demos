import { describe, expect, it } from "bun:test"
import {
  DEFAULT_SPEEDS,
  inverseProgressFromLayerY,
  layerOffsetY,
  scrollProgress,
} from "./parallax"

describe("p 到图层位移映射", () => {
  it("单调且可逆", () => {
    const samples = [0, 0.12, 0.33, 0.5, 0.77, 1]
    for (const layer of ["scene", "mid", "near"] as const) {
      let prev = -Infinity
      for (const p of samples) {
        const y = layerOffsetY(p, layer, DEFAULT_SPEEDS)
        expect(y).toBeGreaterThanOrEqual(prev)
        prev = y
        const back = inverseProgressFromLayerY(y, layer, DEFAULT_SPEEDS)
        expect(back).toBeCloseTo(p, 5)
      }
    }
  })

  it("z-near 位移幅度大于 z-scene", () => {
    for (const p of [0.1, 0.4, 0.9]) {
      const scene = Math.abs(layerOffsetY(p, "scene", DEFAULT_SPEEDS))
      const near = Math.abs(layerOffsetY(p, "near", DEFAULT_SPEEDS))
      expect(near).toBeGreaterThan(scene)
      expect(near / scene).toBeGreaterThanOrEqual(2)
    }
  })
})

describe("scrollProgress", () => {
  it("边界正确", () => {
    expect(scrollProgress(0, 3000, 900)).toBe(0)
    expect(scrollProgress(2100, 3000, 900)).toBe(1)
  })
})