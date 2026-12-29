import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { createFire, createLava, createFireSound, palettes, prepareFireSound } from 'fireyjs'
import {
  cameraDistance,
  getPresetMeta,
  qualityPixelRatio,
  type LabPresetId,
  type PaletteId,
} from './lab-config'
import { windVector, type QualityId } from './params'

export type RenderBackend = 'WebGL2' | 'WebGPU'

export interface LabRuntimeStatus {
  fps: number
  backend: RenderBackend
  lit: boolean
  radiance: number
}

type FireEffect = {
  kind: 'fire'
  instance: Awaited<ReturnType<typeof createFire>>
  ignite: (t: number) => void
  extinguish: (t: number) => void
  set: (opts: Record<string, unknown>) => void
  update: (t: number) => SimState
  needsFrame: boolean
  dispose: () => void
  light: PointLight | null
}

type LavaEffect = {
  kind: 'lava'
  instance: Awaited<ReturnType<typeof createLava>>
  ignite: () => void
  extinguish: () => void
  set: (opts: Record<string, unknown>) => void
  update: (t: number) => { power?: number; radiance?: number }
  needsFrame: boolean
  dispose: () => void
  light: null
}

type ActiveEffect = FireEffect | LavaEffect

type SimState = { power?: number; radiance?: number }

export interface FireLabSceneOptions {
  container: HTMLElement
  presetId: LabPresetId
  palette: PaletteId
  quality: QualityId
  preferWebGPU: boolean
  onStatus: (status: LabRuntimeStatus) => void
}

/** 托管 Three.js 场景、FireyJS 效应与音频总线 */
export class FireLabScene {
  readonly scene = new Scene()
  readonly camera: PerspectiveCamera
  private renderer: WebGLRenderer | null = null
  private backend: RenderBackend = 'WebGL2'
  private controls: OrbitControls | null = null
  private floor: Mesh | null = null
  private rimLight: HemisphereLight | null = null
  private effect: ActiveEffect | null = null
  private palette: PaletteId
  private quality: QualityId
  private presetId: LabPresetId
  private clockOrigin = performance.now()
  private simTime = 0
  private speed = 1
  private paused = false
  private windStrength = 0.15
  private windDirection = 35
  private lit = true
  private raf = 0
  private disposed = false
  private frameCount = 0
  private fpsMeasured = performance.now()
  private audioContext: AudioContext | null = null
  private fireSound: ReturnType<typeof createFireSound> | null = null
  private soundEnabled = false
  private onStatus: (status: LabRuntimeStatus) => void
  private container: HTMLElement

  constructor(options: FireLabSceneOptions) {
    this.container = options.container
    this.presetId = options.presetId
    this.palette = options.palette
    this.quality = options.quality
    this.onStatus = options.onStatus
    this.scene.background = new Color(0x050507)
    this.scene.fog = null
    const meta = getPresetMeta(options.presetId)
    this.camera = new PerspectiveCamera(
      meta.frame.fov,
      1,
      0.02,
      120,
    )
    void this.bootstrap(options.preferWebGPU)
  }

  private async bootstrap(preferWebGPU: boolean) {
    const renderer = await this.createRenderer(preferWebGPU)
    if (this.disposed) {
      renderer.dispose()
      return
    }
    this.renderer = renderer
    this.container.appendChild(renderer.domElement)
    renderer.domElement.className = 'h-full w-full touch-none outline-none'
    this.configureRenderer(renderer)
    this.controls = new OrbitControls(this.camera, renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.maxPolarAngle = Math.PI * 0.49
    this.controls.minDistance = 0.25
    this.controls.maxDistance = cameraDistance(getPresetMeta(this.presetId).frame) * 2.4
    this.scene.add(new AmbientLight(0x1a1a22, 0.35))
    this.rimLight = new HemisphereLight(0x8888aa, 0x0a0a0c, 0.45)
    this.scene.add(this.rimLight)
    this.applyCameraFrame()
    this.rebuildFloor()
    await this.loadEffect()
    this.resize()
    this.loop()
  }

  private async createRenderer(preferWebGPU: boolean) {
    if (preferWebGPU && typeof navigator !== 'undefined' && 'gpu' in navigator) {
      try {
        const { WebGPURenderer } = await import('three/webgpu')
        const gpu = new WebGPURenderer({ antialias: true })
        await gpu.init()
        const backend = gpu.backend as { isWebGPUBackend?: boolean }
        if (backend?.isWebGPUBackend) {
          this.backend = 'WebGPU'
          return gpu as unknown as WebGLRenderer
        }
        gpu.dispose()
      } catch {
        /* 回退 WebGL */
      }
    }
    this.backend = 'WebGL2'
    return new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  }

  private configureRenderer(renderer: WebGLRenderer) {
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.92
    renderer.setClearColor(0x050507, 1)
    const dpr = Math.min(qualityPixelRatio(this.quality), window.devicePixelRatio || 1)
    renderer.setPixelRatio(dpr)
  }

  private applyCameraFrame() {
    const { frame } = getPresetMeta(this.presetId)
    this.camera.fov = frame.fov
    this.camera.position.set(...frame.position)
    this.camera.lookAt(...frame.target)
    if (this.controls) {
      this.controls.target.set(...frame.target)
      this.controls.update()
    }
  }

  private rebuildFloor() {
    if (this.floor) {
      this.floor.geometry.dispose()
      ;(this.floor.material as MeshStandardMaterial).dispose()
      this.scene.remove(this.floor)
    }
    const { floorRadius } = getPresetMeta(this.presetId)
    const geo = new PlaneGeometry(floorRadius * 2, floorRadius * 2, 1, 1)
    const mat = new MeshStandardMaterial({
      color: 0x0b0b10,
      roughness: 0.92,
      metalness: 0.08,
    })
    this.floor = new Mesh(geo, mat)
    this.floor.rotation.x = -Math.PI / 2
    this.floor.position.y = 0
    this.floor.receiveShadow = true
    this.scene.add(this.floor)
  }

  private async loadEffect() {
    this.disposeEffect()
    if (!this.renderer) return
    const meta = getPresetMeta(this.presetId)
    const wind = windVector(this.windStrength, this.windDirection)
    const paletteRef = palettes[this.palette as keyof typeof palettes]
    if (meta.kind === 'lava') {
      const instance = await createLava({
        renderer: this.renderer,
        preset: 'lava',
        quality: this.quality,
        seed: 4242,
        scale: 0.42,
        wind,
      })
      instance.set({ palette: this.palette, intensity: this.lit ? 1 : 0 })
      this.scene.add(instance.object)
      this.effect = {
        kind: 'lava',
        instance,
        ignite: () => instance.ignite(),
        extinguish: () => instance.extinguish(),
        set: (opts) => instance.set(opts),
        update: (t) => instance.update(t),
        get needsFrame() {
          return instance.needsFrame
        },
        dispose: () => instance.dispose(),
        light: null,
      }
    } else {
      const instance = await createFire({
        renderer: this.renderer,
        preset: meta.fireyPreset,
        quality: this.quality,
        seed: 6138,
        palette: this.palette,
        wind,
        intensity: this.lit ? 1 : 0,
      })
      if (!this.lit) instance.extinguish(0)
      this.scene.add(instance.object)
      if (instance.light) {
        instance.light.color.set(paletteRef.light)
      }
      this.effect = {
        kind: 'fire',
        instance,
        ignite: (t) => instance.ignite(t),
        extinguish: (t) => instance.extinguish(t),
        set: (opts) => instance.set(opts),
        update: (t) => instance.update(t),
        get needsFrame() {
          return instance.needsFrame
        },
        dispose: () => instance.dispose(),
        light: instance.light,
      }
    }
    this.syncWind()
    this.syncPaletteLight()
  }

  private disposeEffect() {
    if (!this.effect) return
    this.effect.dispose()
    this.effect = null
  }

  private syncWind() {
    if (!this.effect) return
    const wind = windVector(this.windStrength, this.windDirection)
    this.effect.set({ wind })
  }

  private syncPaletteLight() {
    const paletteRef = palettes[this.palette as keyof typeof palettes]
    if (this.rimLight) {
      const c = new Color(paletteRef.light)
      this.rimLight.color.copy(c)
      this.rimLight.groundColor.set(0x0a0a0c)
    }
    if (this.effect?.kind === 'fire' && this.effect.light) {
      this.effect.light.color.set(paletteRef.light)
    }
    this.effect?.set({ palette: this.palette })
  }

  resize() {
    if (!this.renderer) return
    const { clientWidth: w, clientHeight: h } = this.container
    if (w < 1 || h < 1) return
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
  }

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = (now - this.clockOrigin) / 1000
    this.clockOrigin = now
    if (!this.paused) {
      this.simTime += dt * this.speed
    }
    if (this.effect) {
      const state = this.effect.update(this.simTime)
      if (this.fireSound && this.soundEnabled) {
        const intensity = Math.min(
          1,
          Math.max(0, (state.power ?? 0) * (state.radiance ?? 1)),
        )
        this.fireSound.set({ intensity, wind: this.windStrength })
      }
      if (this.frameCount++ > 0 && now - this.fpsMeasured >= 500) {
        const fps = (this.frameCount * 1000) / (now - this.fpsMeasured)
        this.frameCount = 0
        this.fpsMeasured = now
        this.onStatus({
          fps: Math.round(fps),
          backend: this.backend,
          lit: this.lit,
          radiance: state.radiance ?? 0,
        })
      }
    }
    this.controls?.update()
    this.renderer?.render(this.scene, this.camera)
  }

  async setPreset(presetId: LabPresetId) {
    if (presetId === this.presetId) return
    this.presetId = presetId
    this.applyCameraFrame()
    this.rebuildFloor()
    if (this.controls) {
      this.controls.maxDistance = cameraDistance(getPresetMeta(presetId).frame) * 2.4
    }
    await this.loadEffect()
    if (this.fireSound) {
      const meta = getPresetMeta(presetId)
      this.fireSound.set({ profile: meta.soundProfile })
    }
  }

  async setQuality(quality: QualityId) {
    if (quality === this.quality) return
    this.quality = quality
    if (this.renderer) {
      const dpr = Math.min(qualityPixelRatio(quality), window.devicePixelRatio || 1)
      this.renderer.setPixelRatio(dpr)
    }
    await this.loadEffect()
  }

  setPalette(palette: PaletteId) {
    this.palette = palette
    this.syncPaletteLight()
  }

  setWind(strength: number, directionDeg: number) {
    this.windStrength = strength
    this.windDirection = directionDeg
    this.syncWind()
  }

  setSpeed(speed: number) {
    this.speed = speed
  }

  setPaused(paused: boolean) {
    this.paused = paused
    this.clockOrigin = performance.now()
  }

  setLit(lit: boolean) {
    if (lit === this.lit) return
    this.lit = lit
    if (!this.effect) return
    if (lit) {
      this.effect.ignite(this.simTime)
      this.effect.set({ intensity: 1 })
    } else {
      this.effect.extinguish(this.simTime)
      this.effect.set({ intensity: 0 })
    }
  }

  async enableSound(): Promise<boolean> {
    if (this.soundEnabled) return true
    if (!this.audioContext) {
      this.audioContext = new AudioContext()
    }
    const ctx = this.audioContext
    if (ctx.state === 'suspended') {
      await ctx.resume()
    }
    await prepareFireSound(ctx)
    const meta = getPresetMeta(this.presetId)
    this.fireSound?.dispose()
    this.fireSound = createFireSound({
      context: ctx,
      profile: meta.soundProfile,
      seed: 91,
      intensity: 0.55,
      gain: 0.38,
    })
    this.soundEnabled = true
    return true
  }

  disableSound() {
    this.soundEnabled = false
    this.fireSound?.set({ intensity: 0, gain: 0 })
  }

  getSoundEnabled() {
    return this.soundEnabled
  }

  async setPreferWebGPU(prefer: boolean) {
    if (!this.renderer) return
    const canvas = this.renderer.domElement
    const parent = canvas.parentElement
    this.cancelLoop()
    const snap = this.simTime
    this.disposeEffect()
    this.renderer.dispose()
    this.renderer = null
    const next = await this.createRenderer(prefer)
    this.renderer = next
    if (parent) parent.appendChild(next.domElement)
    next.domElement.className = canvas.className
    this.configureRenderer(next)
    this.controls?.dispose()
    this.controls = new OrbitControls(this.camera, next.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.maxPolarAngle = Math.PI * 0.49
    const target = getPresetMeta(this.presetId).frame.target
    this.controls.target.set(target[0], target[1], target[2])
    this.applyCameraFrame()
    this.simTime = snap
    await this.loadEffect()
    this.resize()
    if (!this.disposed) this.loop()
  }

  private cancelLoop() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  dispose() {
    this.disposed = true
    this.cancelLoop()
    this.controls?.dispose()
    this.disposeEffect()
    this.fireSound?.dispose()
    this.audioContext?.close().catch(() => {})
    if (this.floor) {
      this.floor.geometry.dispose()
      ;(this.floor.material as MeshStandardMaterial).dispose()
    }
    this.renderer?.dispose()
    if (this.renderer?.domElement.parentElement) {
      this.renderer.domElement.remove()
    }
  }
}