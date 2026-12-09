import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Mesh, PerspectiveCamera, Raycaster, Scene, WebGLRenderer } from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import {
  ClothPresets,
  SoftBodyPresets,
  createClothGrid,
  createTetSphere,
  createWorld,
  probeCapabilities,
  type ClothBody,
  type DeformableBody,
  type GrabHandle,
  type SoftBody,
  type Vec3Tuple,
  type World,
} from 'nedo-web-sim'
import {
  createGeometryFromCloth,
  createGeometryFromTetMesh,
  createThreeBinding,
  getWebGPUDevice,
  type ThreeBinding,
} from 'nedo-web-sim/three'
import type {
  ClothPresetId,
  PlaygroundTelemetry,
  SceneKind,
  SoftPresetId,
} from './types.ts'

const FIXED_DT = 1 / 300
const MAX_SUBSTEPS = 5

type ThreeModule = typeof import('three')

interface GrabState {
  pointerId: number
  pending: boolean
  released: boolean
  handle: GrabHandle | null
  target: Vec3Tuple
}

export class NedoPlayground {
  private container: HTMLElement | null = null
  private renderer: WebGLRenderer | WebGPURenderer | null = null
  private scene: Scene | null = null
  private camera: PerspectiveCamera | null = null
  private controls: OrbitControls | null = null
  private world: World | null = null
  private binding: ThreeBinding | null = null
  private deformBody: DeformableBody | null = null
  private clothBody: ClothBody | null = null
  private softBody: SoftBody | null = null
  private initialPositions: Float32Array | null = null
  private sceneKind: SceneKind = 'cloth'
  private clothPreset: ClothPresetId = 'cotton'
  private softPreset: SoftPresetId = 'jelly'
  private useWebGpu = false
  private cpuFallback = false
  private vertexCount = 0
  private disposed = false
  private raf = 0
  private accum = 0
  private lastFrame = 0
  private fps = 0
  private grab: GrabState | null = null
  private raycaster: Raycaster | null = null
  private pickPositions = new Float32Array(0)
  private onTelemetry: ((t: PlaygroundTelemetry) => void) | null = null
  private THREE: ThreeModule | null = null
  private colliders: import('nedo-web-sim').Collider[] = []

  private readonly onPointerDown = (e: PointerEvent) => this.handlePointerDown(e)
  private readonly onPointerMove = (e: PointerEvent) => this.handlePointerMove(e)
  private readonly onPointerUp = (e: PointerEvent) => this.handlePointerUp(e)
  private readonly onResize = () => this.handleResize()

  setTelemetryListener(fn: ((t: PlaygroundTelemetry) => void) | null): void {
    this.onTelemetry = fn
  }

  async mount(container: HTMLElement): Promise<void> {
    this.container = container
    const caps = await probeCapabilities()
    this.useWebGpu = caps.webgpu
    this.cpuFallback = !caps.webgpu

    if (this.useWebGpu) {
      const mod = await import('three/webgpu')
      this.THREE = mod as unknown as ThreeModule
      const renderer = new mod.WebGPURenderer({ antialias: true, alpha: true })
      await renderer.init()
      this.renderer = renderer
    } else {
      const mod = await import('three')
      this.THREE = mod
      this.renderer = new mod.WebGLRenderer({ antialias: true, alpha: true })
    }

    const THREE = this.THREE!
    const w = container.clientWidth || 800
    const h = container.clientHeight || 600
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(w, h, false)
    container.appendChild(this.renderer.domElement)
    container.classList.add('sim-canvas')

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#12141c')
    this.scene.fog = new THREE.Fog('#12141c', 3.5, 9)

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 40)
    this.camera.position.set(1.35, 0.95, 1.55)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.target.set(0, 0.28, 0)
    this.controls.maxPolarAngle = Math.PI * 0.48
    this.controls.minDistance = 0.65
    this.controls.maxDistance = 4.5

    const hemi = new THREE.HemisphereLight(0xb8c8ff, 0x2a2418, 0.55)
    this.scene.add(hemi)
    const key = new THREE.DirectionalLight(0xfff4e8, 1.1)
    key.position.set(2.2, 3.5, 1.8)
    key.castShadow = true
    this.scene.add(key)

    this.raycaster = new THREE.Raycaster()

    const device = this.useWebGpu && this.renderer ? getWebGPUDevice(this.renderer) : null
    this.world = await createWorld({
      backend: this.useWebGpu ? 'webgpu' : 'cpu-ref',
      device: device ?? undefined,
      precision: 'auto',
      fixedDt: FIXED_DT,
      solverIterations: 5,
      maxSubsteps: MAX_SUBSTEPS,
      contact: {
        dat: this.useWebGpu,
        selfContact: this.useWebGpu,
        queryRadius: 0.015,
        clothContactRadius: 0.003,
        clothContactStiffness: 1200,
        bodyContactRadius: 0.004,
        bodyContactStiffness: 2500,
      },
    })

    if (this.useWebGpu) {
      await this.world.warmPipelines(['cloth', 'tet', 'selfContact', 'skinning', 'telemetry'])
    }

    await this.buildSceneContent()
    this.wirePointerEvents()
    window.addEventListener('resize', this.onResize)
    this.lastFrame = performance.now()
    this.loop()
  }

  private async buildSceneContent(): Promise<void> {
    const THREE = this.THREE!
    const world = this.world!
    const scene = this.scene!

    this.clearDeformable()
    while (scene.children.length > 2) {
      const obj = scene.children[scene.children.length - 1]
      scene.remove(obj)
      if ('geometry' in obj && obj.geometry) {
        ;(obj as Mesh).geometry.dispose()
      }
    }

    this.colliders.push(
      world.addCollider({
        type: 'plane',
        normal: [0, 1, 0],
        offset: 0,
        friction: 0.75,
        label: 'floor',
      }),
    )

    const floorGeo = new THREE.CircleGeometry(2.2, 48)
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#2a2f3d',
      roughness: 0.85,
      metalness: 0.05,
    })
    const floor = new THREE.Mesh(floorGeo, floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.001
    floor.receiveShadow = true
    scene.add(floor)

    if (this.renderer && 'shadowMap' in this.renderer) {
      this.renderer.shadowMap.enabled = true
    }

    if (this.sceneKind === 'cloth') {
      await this.buildClothScene(THREE, world, scene)
    } else {
      await this.buildSoftScene(THREE, world, scene)
    }

    this.emitTelemetry()
  }

  private async buildClothScene(
    THREE: ThreeModule,
    world: World,
    scene: Scene,
  ): Promise<void> {
    const segs = this.useWebGpu ? 22 : 3
    const clothMesh = createClothGrid({
      width: this.useWebGpu ? 0.58 : 0.32,
      height: this.useWebGpu ? 0.58 : 0.32,
      segmentsX: segs,
      segmentsY: segs,
      center: [0, this.useWebGpu ? 0.52 : 0.38, 0],
    })

    const sphereRadius = this.useWebGpu ? 0.17 : 0.1
    this.colliders.push(
      world.addCollider({
        type: 'sphere',
        center: [0, sphereRadius, 0],
        radius: sphereRadius,
        friction: 0.72,
        label: 'ball',
      }),
    )

    const sphereGeo = new THREE.SphereGeometry(sphereRadius, 48, 32)
    const sphereMat = new THREE.MeshStandardMaterial({
      color: '#c9a66b',
      roughness: 0.35,
      metalness: 0.15,
    })
    const sphereVis = new THREE.Mesh(sphereGeo, sphereMat)
    sphereVis.position.set(0, sphereRadius, 0)
    sphereVis.castShadow = true
    sphereVis.receiveShadow = true
    scene.add(sphereVis)

    const cloth = world.addCloth({
      positions: clothMesh.positions,
      triangles: clothMesh.triangles,
      material: { ...ClothPresets[this.clothPreset] },
      label: 'playground-cloth',
    })
    this.clothBody = cloth
    this.deformBody = cloth
    this.vertexCount = cloth.vertexCount
    this.initialPositions = new Float32Array(clothMesh.positions)

    const clothGeo = createGeometryFromCloth(
      clothMesh.positions,
      clothMesh.triangles,
      clothMesh.uvs,
    )
    const clothMat = new THREE.MeshStandardMaterial({
      color: '#e8e4dc',
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
    const clothVis = new THREE.Mesh(clothGeo, clothMat)
    clothVis.castShadow = true
    clothVis.receiveShadow = true
    scene.add(clothVis)

    this.binding = createThreeBinding({
      renderer: this.renderer!,
      world,
      body: cloth,
      mesh: clothVis,
      syncNormals: true,
    })

    this.pickPositions = new Float32Array(cloth.vertexCount * 3)
    const pos = await cloth.readPositions()
    this.pickPositions.set(pos.subarray(0, this.pickPositions.length))
  }

  private async buildSoftScene(
    THREE: ThreeModule,
    world: World,
    scene: Scene,
  ): Promise<void> {
    const tetMesh = this.useWebGpu
      ? createTetSphere({ radius: 0.13, resolution: 5, center: [0, 0.42, 0] })
      : createTetSphere({ radius: 0.09, resolution: 3, center: [0, 0.28, 0] })

    const soft = world.addSoftBody({
      positions: tetMesh.positions,
      tetrahedra: tetMesh.tetrahedra,
      material: { ...SoftBodyPresets[this.softPreset] },
      label: 'playground-soft',
    })
    this.softBody = soft
    this.deformBody = soft
    this.vertexCount = soft.vertexCount
    this.initialPositions = new Float32Array(tetMesh.positions)

    const softGeo = createGeometryFromTetMesh(tetMesh.positions, tetMesh.tetrahedra)
    const softMat = new THREE.MeshPhysicalMaterial({
      color: '#ff9ecf',
      roughness: 0.25,
      metalness: 0,
      transmission: this.useWebGpu ? 0.35 : 0,
      thickness: 0.4,
      clearcoat: 0.2,
    })
    const softVis = new THREE.Mesh(softGeo, softMat)
    softVis.castShadow = true
    softVis.receiveShadow = true
    scene.add(softVis)

    this.binding = createThreeBinding({
      renderer: this.renderer!,
      world,
      body: soft,
      mesh: softVis,
      syncNormals: true,
    })

    this.pickPositions = new Float32Array(soft.vertexCount * 3)
    const pos = await soft.readPositions()
    this.pickPositions.set(pos.subarray(0, this.pickPositions.length))
  }

  private clearDeformable(): void {
    if (!this.world) return
    if (this.clothBody) {
      this.world.removeBody(this.clothBody)
      this.clothBody = null
    }
    if (this.softBody) {
      this.world.removeBody(this.softBody)
      this.softBody = null
    }
    this.binding?.dispose()
    this.binding = null
    this.deformBody = null
    for (const c of this.colliders) {
      this.world.removeCollider(c)
    }
    this.colliders = []
  }

  async setSceneKind(kind: SceneKind): Promise<void> {
    if (this.sceneKind === kind || !this.world) return
    this.sceneKind = kind
    await this.buildSceneContent()
  }

  setClothPreset(id: ClothPresetId): void {
    this.clothPreset = id
    if (this.clothBody) {
      this.clothBody.setMaterial({ ...ClothPresets[id] })
    }
  }

  setSoftPreset(id: SoftPresetId): void {
    this.softPreset = id
    if (this.softBody) {
      this.softBody.setMaterial({ ...SoftBodyPresets[id] })
    }
  }

  reset(): void {
    if (this.deformBody && this.initialPositions) {
      this.deformBody.reset(this.initialPositions)
    }
    this.releaseGrab()
  }

  dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.onResize)
    this.unwirePointerEvents()
    this.releaseGrab()
    this.clearDeformable()
    this.world?.dispose()
    this.controls?.dispose()
    if (this.renderer) {
      this.renderer.dispose()
      this.renderer.domElement.remove()
    }
    this.container?.classList.remove('sim-canvas', 'grabbing')
    this.container = null
  }

  private loop = (): void => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000)
    this.lastFrame = now
    this.fps = this.fps * 0.9 + (1 / Math.max(dt, 1e-6)) * 0.1

    if (this.world) {
      this.accum += dt
      while (this.accum >= FIXED_DT * MAX_SUBSTEPS) {
        this.world.advance(FIXED_DT * MAX_SUBSTEPS)
        this.accum -= FIXED_DT * MAX_SUBSTEPS
      }
      if (this.accum >= FIXED_DT) {
        const steps = Math.floor(this.accum / FIXED_DT)
        this.world.advance(steps * FIXED_DT)
        this.accum -= steps * FIXED_DT
      }
    }

    this.binding?.update()
    this.controls?.update()
    if (this.deformBody && this.pickPositions.length) {
      void this.deformBody.readPositions(this.pickPositions).catch(() => {})
    }
    this.renderer?.render(this.scene!, this.camera!)
    this.emitTelemetry()
  }

  private emitTelemetry(): void {
    this.onTelemetry?.({
      fps: Math.round(this.fps),
      vertexCount: this.vertexCount,
      backendLabel: this.cpuFallback
        ? 'CPU 参考后端（非实时）'
        : 'WebGPU（NeDO 实时）',
      cpuFallback: this.cpuFallback,
    })
  }

  private wirePointerEvents(): void {
    const el = this.renderer?.domElement
    if (!el) return
    el.addEventListener('pointerdown', this.onPointerDown)
    el.addEventListener('pointermove', this.onPointerMove)
    el.addEventListener('pointerup', this.onPointerUp)
    el.addEventListener('pointercancel', this.onPointerUp)
  }

  private unwirePointerEvents(): void {
    const el = this.renderer?.domElement
    if (!el) return
    el.removeEventListener('pointerdown', this.onPointerDown)
    el.removeEventListener('pointermove', this.onPointerMove)
    el.removeEventListener('pointerup', this.onPointerUp)
    el.removeEventListener('pointercancel', this.onPointerUp)
  }

  private handleResize(): void {
    if (!this.container || !this.camera || !this.renderer) return
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
  }

  private setRay(clientX: number, clientY: number): void {
    const THREE = this.THREE!
    const el = this.renderer!.domElement
    const rect = el.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * 2 - 1
    const y = -((clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster!.setFromCamera(new THREE.Vector2(x, y), this.camera!)
  }

  private pickVertex(): number | null {
    if (!this.deformBody || !this.raycaster) return null
    const ray = this.raycaster.ray
    const p = this.pickPositions
    const n = p.length / 3
    let best = -1
    let bestDist = 0.06
    const THREE = this.THREE
    if (!THREE) return null
    const tmp = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      tmp.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])
      const dist = ray.distanceToPoint(tmp)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    }
    return best >= 0 ? best : null
  }

  private handlePointerDown(e: PointerEvent): void {
    if (e.button !== 0 || this.grab || !this.deformBody) return
    this.setRay(e.clientX, e.clientY)
    const vtx = this.pickVertex()
    if (vtx === null) return
    e.preventDefault()
    e.stopPropagation()
    this.controls!.enabled = false
    this.renderer!.domElement.setPointerCapture(e.pointerId)
    const p = this.pickPositions
    const target: Vec3Tuple = [p[vtx * 3], p[vtx * 3 + 1], p[vtx * 3 + 2]]
    const state: GrabState = {
      pointerId: e.pointerId,
      pending: false,
      released: false,
      handle: this.deformBody.grab(vtx, target, {
        stiffness: 120,
        radius: this.useWebGpu ? 0.04 : 0.025,
        maxForce: 2.5,
        damping: 0.35,
      }),
      target,
    }
    this.grab = state
    this.container?.classList.add('grabbing')
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.grab || this.grab.released || e.pointerId !== this.grab.pointerId) return
    this.setRay(e.clientX, e.clientY)
    const THREE = this.THREE!
    const plane = new THREE.Plane()
    const hit = new THREE.Vector3()
    const camDir = new THREE.Vector3()
    this.camera!.getWorldDirection(camDir)
    plane.setFromNormalAndCoplanarPoint(camDir, new THREE.Vector3(...this.grab.target))
    if (!this.raycaster!.ray.intersectPlane(plane, hit)) return
    this.grab.handle?.setTarget([hit.x, Math.max(0.03, hit.y), hit.z])
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.grab || e.pointerId !== this.grab.pointerId) return
    this.releaseGrab()
  }

  private releaseGrab(): void {
    if (!this.grab) return
    this.grab.released = true
    this.grab.handle?.release()
    this.grab = null
    if (this.controls) this.controls.enabled = true
    this.container?.classList.remove('grabbing')
  }
}