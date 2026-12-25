import {
  draw,
  frameLoop,
  init,
  storage,
  surface,
  uniforms,
  type Draw,
  type Gpu,
  type Surface,
} from 'vgpu'
import { createDefaultTrack, getTrackBounds } from '../physics/track'
import type { CarDef, RaceConfig, RaceSnapshot } from '../physics/types'
import { CAR_LEN } from '../physics/simulate'
import raceWgsl from './race.wgsl'
import type { RendererBackend } from './types'

const CAR_CAPACITY = 4
const CAR_STRIDE_FLOATS = 8

export async function createVgpuRenderer(
  canvas: HTMLCanvasElement,
): Promise<RendererBackend> {
  const gpu = await init()
  const config: RaceConfig = createDefaultTrack()
  const bounds = getTrackBounds(config)
  const padding = 40
  const worldMin: [number, number] = [
    bounds.minX - padding,
    bounds.minY - padding,
  ]
  const worldMax: [number, number] = [
    bounds.maxX + padding,
    bounds.maxY + padding,
  ]

  const centerlineData = new Float32Array(config.centerline.length * 2)
  for (let i = 0; i < config.centerline.length; i++) {
    const p = config.centerline[i]!
    centerlineData[i * 2] = p.x + config.worldOffset.x
    centerlineData[i * 2 + 1] = p.y + config.worldOffset.y
  }

  const centerlineBuf = storage(gpu, centerlineData.byteLength, {
    access: 'read',
  })
  centerlineBuf.write(centerlineData)

  const carData = new Float32Array(CAR_CAPACITY * CAR_STRIDE_FLOATS)
  const carsBuf = storage(gpu, carData.byteLength, { access: 'read' })

  const sceneUniform = uniforms(gpu, {
    resolution: [1, 1] as [number, number],
    worldMin,
    worldMax,
    trackWidth: config.trackWidth,
    carCount: 0,
    _pad: [0, 0] as [number, number],
  })

  const output: Surface = surface(gpu, canvas, { dpr: [1, 2] })
  const racerDraw: Draw = draw(gpu, {
    shader: raceWgsl,
    label: 'race-topdown',
    set: {
      scene: sceneUniform,
      cars: carsBuf,
      centerline: centerlineBuf,
    },
  })

  let latest: RaceSnapshot | null = null
  let defs: CarDef[] = []
  let disposed = false

  const pushScene = () => {
    sceneUniform.set({
      resolution: [output.size[0], output.size[1]],
      worldMin,
      worldMax,
      trackWidth: config.trackWidth,
      carCount: Math.min(defs.length, CAR_CAPACITY),
      _pad: [0, 0],
    })
  }

  const pushCars = (snap: RaceSnapshot) => {
    for (let i = 0; i < CAR_CAPACITY; i++) {
      const car = snap.cars[i]
      const def = defs[i]
      const base = i * CAR_STRIDE_FLOATS
      if (car && def) {
        carData[base] = car.x
        carData[base + 1] = car.y
        carData[base + 2] = car.angle
        carData[base + 3] = CAR_LEN
        carData[base + 4] = def.color[0]
        carData[base + 5] = def.color[1]
        carData[base + 6] = def.color[2]
        carData[base + 7] = 1
      } else {
        carData.fill(0, base, base + CAR_STRIDE_FLOATS)
      }
    }
    carsBuf.write(carData)
  }

  const resize = () => {
    pushScene()
  }

  const loop = frameLoop(gpu, (frame) => {
    if (latest) {
      pushCars(latest)
    }
    frame.pass(output, racerDraw)
  })

  pushScene()

  return {
    kind: 'vgpu',
    label: 'vgpu (WebGPU)',
    resize,
    render(snap, carDefs) {
      latest = snap
      defs = carDefs
    },
    dispose() {
      if (disposed) return
      disposed = true
      loop.stop()
      ;(gpu as Gpu).dispose()
    },
  }
}

export async function webgpuAvailable(): Promise<boolean> {
  if (!navigator.gpu) return false
  try {
    const adapter = await navigator.gpu.requestAdapter()
    return adapter !== null
  } catch {
    return false
  }
}