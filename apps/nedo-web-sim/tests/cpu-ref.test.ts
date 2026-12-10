import { describe, expect, it } from 'bun:test'
import { ClothPresets } from '../vendor/nedo-web-sim/src/core/types.ts'
import { createClothGrid } from '../vendor/nedo-web-sim/src/core/mesh/primitives.ts'
import { createWorld } from '../vendor/nedo-web-sim/src/core/World.ts'

describe('cpu-ref 小布料稳定性', () => {
  it('步进后无 NaN，固定顶点保持不动', async () => {
    const world = await createWorld({
      backend: 'cpu-ref',
      gravity: [0, -9.81, 0],
      fixedDt: 1 / 300,
      solverIterations: 5,
      maxSubsteps: 5,
    })

    const clothMesh = createClothGrid({
      width: 0.3,
      height: 0.3,
      segmentsX: 2,
      segmentsY: 2,
      center: [0, 0.5, 0],
    })

    const cloth = world.addCloth({
      positions: clothMesh.positions,
      triangles: clothMesh.triangles,
      material: ClothPresets.cotton,
      pinnedVertices: [0, 2],
      label: 'test-cloth',
    })

    world.addCollider({ type: 'plane', normal: [0, 1, 0], offset: 0 })

    for (let i = 0; i < 30; i++) {
      world.step(1)
    }

    const clothPos = await cloth.readPositions()
    expect(clothPos[0]).toBeCloseTo(clothMesh.positions[0], 5)
    expect(clothPos[1]).toBeCloseTo(clothMesh.positions[1], 5)
    expect(clothPos[2]).toBeCloseTo(clothMesh.positions[2], 5)

    for (let i = 0; i < clothPos.length; i++) {
      expect(Number.isFinite(clothPos[i])).toBe(true)
    }

    const diag = await world.readDiagnostics()
    expect(diag.nanDetected).toBe(false)
    world.dispose()
  })
})