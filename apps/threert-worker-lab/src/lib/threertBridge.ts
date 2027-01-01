import {
  DirectionalLight,
  InstancedMesh as TrInstancedMesh,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  RecordingEngine,
  Scene,
  SceneBinding,
  resolvePreset,
  type PresetName,
  type SettingsDesc,
  type SyncStats,
} from '@threert/scene'
import type { SceneKind } from '@/scenes/types'

export interface InspectorSnapshot {
  settings: SettingsDesc
  syncStats: SyncStats
  preset: PresetName
  resolvedPreset: ReturnType<typeof resolvePreset>
  engineCallCount: number
  recentCalls: [string, ...unknown[]][]
}

export class ThreeRTBridge {
  readonly recording = new RecordingEngine()
  readonly scene = new Scene()
  readonly camera: PerspectiveCamera
  readonly binding: SceneBinding
  private preset: PresetName = 'cinematic'
  private lastStats: SyncStats = { created: 0, updated: 0, removed: 0 }

  constructor(width = 1280, height = 720) {
    this.camera = new PerspectiveCamera(50, width / height, 0.1, 200)
    this.camera.position.set(0, 6, 14)
    this.camera.lookAt(0, 3, 0)
    this.scene.add(this.camera)

    const sun = new DirectionalLight(0xfff2e0, 85000)
    sun.position.set(8, 18, 6)
    this.scene.add(sun)

    const ground = new Mesh(
      new PlaneGeometry(40, 40),
      new MeshStandardMaterial({ color: 0x8b6f47, roughness: 0.92 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.y = 0
    this.scene.add(ground)

    this.binding = new SceneBinding(this.recording, this.scene, this.camera, {
      name: 'ThreeRTWorkerLab',
      preset: this.preset,
      width,
      height,
      overrides: resolvePreset(this.preset).post as Record<string, unknown>,
    })
    this.lastStats = this.binding.sync()
  }

  setPreset(name: PresetName): void {
    this.preset = name
    this.binding.options.preset = name
    this.binding.options.overrides = resolvePreset(name).post as Record<string, unknown>
    const exposureEv = name === 'cinematic' ? 9.5 : 11.2
    this.camera.exposure = { mode: 'manual', ev100: exposureEv }
    this.lastStats = this.binding.sync()
  }

  attachPageInstances(count: number, sceneKind: SceneKind): TrInstancedMesh {
    const geo = new PlaneGeometry(0.28, 0.4)
    const mat = new MeshStandardMaterial({
      color: sceneKind === 'gallery' ? 0xe8dcc8 : 0xf5f0e6,
      roughness: 0.75,
      metalness: 0.02,
      side: 2,
    })
    const inst = new TrInstancedMesh(geo, mat, count)
    inst.name = 'AerodynamicPages'
    this.scene.add(inst)
    this.lastStats = this.binding.sync()
    return inst
  }

  syncInstanceMatrices(inst: TrInstancedMesh, count: number, matrices: Float32Array): SyncStats {
    inst.count = count
    inst.instanceMatrix.array.set(matrices.subarray(0, count * 16))
    inst.instanceMatrix.needsUpdate = true
    this.lastStats = this.binding.sync()
    return this.lastStats
  }

  syncFrame(): SyncStats {
    this.lastStats = this.binding.sync()
    return this.lastStats
  }

  getInspectorSnapshot(): InspectorSnapshot {
    const calls = this.recording.take()
    return {
      settings: {
        name: this.binding.options.name ?? 'ThreeRTWorkerLab',
        preset: this.preset,
        overrides: this.binding.options.overrides,
        width: this.binding.options.width ?? 1280,
        height: this.binding.options.height ?? 720,
        time: this.binding.options.time ?? 0,
        camera: this.binding.camera ? 0 : 0,
      },
      syncStats: this.lastStats,
      preset: this.preset,
      resolvedPreset: resolvePreset(this.preset),
      engineCallCount: calls.length,
      recentCalls: calls.slice(-24),
    }
  }
}