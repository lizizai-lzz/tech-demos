import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { PresetName } from '@threert/scene'
import {
  FLOATS_PER_PAGE,
  MATRIX_STRIDE,
  initParticleState,
  stepSimulation,
  type SimulationParams,
} from '@/lib/simulationCore'
import SimWorker from '@/lib/sim.worker?worker'
import type { WorkerRequest, WorkerResponse } from '@/lib/sim.worker'
import { TelemetryCollector, burnMainThread, type ThreadMode } from '@/lib/telemetry'
import { ThreeRTBridge } from '@/lib/threertBridge'
import {
  applyPresetToRenderer,
  buildPagesGlb,
  downloadBytes,
  exportCanvasPng,
} from '@/lib/threertExport'
import { DEFAULT_SCENE_KEY, SCENE_CATALOG } from '@/scenes/sceneCatalog'
import { TelemetryHud } from './TelemetryHud'

export interface ThreeViewportProps {
  sceneKey: string
  pageCount: number
  windVortex: number
  turbulence: number
  useWorker: boolean
  mainThreadLoad: boolean
  preset: PresetName
  paused: boolean
  onInspectorSnapshot: (snap: ReturnType<ThreeRTBridge['getInspectorSnapshot']>) => void
  exportSignal: number
  exportKind: 'glb' | 'png' | null
  onExportDone: () => void
}

const MAX_PAGES = 9600

export function ThreeViewport(props: ThreeViewportProps) {
  const {
    sceneKey,
    pageCount,
    windVortex,
    turbulence,
    useWorker,
    mainThreadLoad,
    preset,
    paused,
    onInspectorSnapshot,
    exportSignal,
    exportKind,
    onExportDone,
  } = props

  const hostRef = useRef<HTMLDivElement>(null)
  const telemetryRef = useRef(new TelemetryCollector())
  const [telemetry, setTelemetry] = useState(telemetryRef.current.snapshot())
  const [histories, setHistories] = useState(telemetryRef.current.getHistories())
  const [threadMode, setThreadMode] = useState<ThreadMode>(useWorker ? 'worker' : 'main')

  const simParamsRef = useRef({ windVortex, turbulence, pageCount, paused, useWorker, mainThreadLoad })
  simParamsRef.current = { windVortex, turbulence, pageCount, paused, useWorker, mainThreadLoad }
  const displayMatricesRef = useRef<Float32Array>(new Float32Array(MAX_PAGES * MATRIX_STRIDE))
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)

  useEffect(() => {
    const mode: ThreadMode = useWorker ? 'worker' : 'main'
    telemetryRef.current.markThreadSwitch(mode)
    setThreadMode(mode)
  }, [useWorker])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const def = SCENE_CATALOG[sceneKey] ?? SCENE_CATALOG[DEFAULT_SCENE_KEY]
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(host.clientWidth, host.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    applyPresetToRenderer(renderer, preset)
    host.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const scene = new THREE.Scene()
    def.build(scene)

    const camera = new THREE.PerspectiveCamera(
      48,
      host.clientWidth / host.clientHeight,
      0.1,
      120,
    )
    camera.position.set(...def.cameraPosition)
    camera.lookAt(...def.lookAt)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.target.set(...def.lookAt)

    const pages = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.28, 0.4, 0.006),
      new THREE.MeshStandardMaterial({
        color: 0xf3ece0,
        roughness: 0.82,
        metalness: 0.03,
        side: THREE.DoubleSide,
      }),
      MAX_PAGES,
    )
    pages.count = pageCount
    pages.castShadow = true
    scene.add(pages)

    const swatch = new THREE.Color()
    for (let i = 0; i < MAX_PAGES; i++) {
      swatch.setHSL((i * 0.013) % 1, 0.25, 0.72)
      pages.setColorAt(i, swatch)
    }
    pages.instanceColor!.needsUpdate = true

    const bridge = new ThreeRTBridge(host.clientWidth, host.clientHeight)
    bridge.setPreset(preset)
    const trPages = bridge.attachPageInstances(MAX_PAGES, def.kind)

    const state = new Float32Array(MAX_PAGES * FLOATS_PER_PAGE)
    initParticleState(state, pageCount, def.bounds, 42)

    let displayMatrices = new Float32Array(MAX_PAGES * MATRIX_STRIDE)
    let workerWriteBuffer = new Float32Array(MAX_PAGES * MATRIX_STRIDE)

    const applyMatrices = (buf: Float32Array) => {
      const tmp = new THREE.Matrix4()
      const n = simParamsRef.current.pageCount
      for (let i = 0; i < n; i++) {
        tmp.fromArray(buf, i * MATRIX_STRIDE)
        pages.setMatrixAt(i, tmp)
      }
      pages.instanceMatrix.needsUpdate = true
      bridge.syncInstanceMatrices(trPages, n, buf)
    }

    const bootstrapParams: SimulationParams = {
      time: 0,
      dt: 1 / 60,
      windVortex,
      turbulence,
      bounds: def.bounds,
      pageCount,
    }
    stepSimulation(state, displayMatrices, bootstrapParams)
    applyMatrices(displayMatrices)
    displayMatricesRef.current = displayMatrices

    const worker = new SimWorker()
    let workerReady = false
    let workerBusy = false
    let lastSimMs = 0

    worker.postMessage({
      type: 'init',
      pageCount,
      bounds: def.bounds,
      seed: 42,
    } satisfies WorkerRequest)

    worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      if (ev.data.type === 'ready') {
        workerReady = true
        return
      }
      lastSimMs = ev.data.stepMs
      const buf = new Float32Array(ev.data.matrixBuffer)
      displayMatrices = buf
      displayMatricesRef.current = displayMatrices
      applyMatrices(displayMatrices)
      workerWriteBuffer = new Float32Array(MAX_PAGES * MATRIX_STRIDE)
      workerBusy = false
    }

    let simTime = 0
    let lastFrameMs = 0

    const animate = () => {
      const frameStart = performance.now()
      controls.update()

      const cfg = simParamsRef.current
      if (!cfg.paused) {
        simTime += 1 / 60
        const simParams: SimulationParams = {
          time: simTime,
          dt: 1 / 60,
          windVortex: cfg.windVortex,
          turbulence: cfg.turbulence,
          bounds: def.bounds,
          pageCount: cfg.pageCount,
        }

        if (cfg.useWorker && workerReady && !workerBusy) {
          workerBusy = true
          const msg: WorkerRequest = {
            type: 'step',
            params: simParams,
            matrixBuffer: workerWriteBuffer,
          }
          worker.postMessage(msg, { transfer: [workerWriteBuffer.buffer] })
        } else if (!cfg.useWorker) {
          const t0 = performance.now()
          stepSimulation(state, displayMatrices, simParams)
          lastSimMs = performance.now() - t0
          displayMatricesRef.current = displayMatrices
          applyMatrices(displayMatrices)
        }

        if (cfg.mainThreadLoad) {
          burnMainThread(16_000 + cfg.pageCount * 3)
        }
      }

      bridge.setPreset(preset)
      bridge.syncFrame()
      applyPresetToRenderer(renderer, preset)
      renderer.render(scene, camera)

      lastFrameMs = performance.now() - frameStart
      telemetryRef.current.tick({ frameMs: lastFrameMs, simMs: lastSimMs })
      setTelemetry(telemetryRef.current.snapshot())
      setHistories(telemetryRef.current.getHistories())
      onInspectorSnapshot(bridge.getInspectorSnapshot())

      requestAnimationFrame(animate)
    }
    const raf = requestAnimationFrame(animate)

    const onResize = () => {
      const w = host.clientWidth
      const h = host.clientHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', onResize)

    const runtime = { renderer, displayMatrices, bridge }

  return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      worker.terminate()
      renderer.dispose()
      host.removeChild(renderer.domElement)
      void runtime
    }
  }, [sceneKey, pageCount, preset, onInspectorSnapshot])

  useEffect(() => {
    if (!exportSignal || !exportKind) return
    const renderer = rendererRef.current
    if (exportKind === 'png' && renderer) {
      const w = renderer.domElement.width
      const h = renderer.domElement.height
      const png = exportCanvasPng(renderer, w, h)
      downloadBytes(png, `threert-lab-${Date.now()}.png`, 'image/png')
    } else if (exportKind === 'glb') {
      const buf = displayMatricesRef.current.slice(0, pageCount * MATRIX_STRIDE)
      const glb = buildPagesGlb(buf, pageCount, sceneKey)
      downloadBytes(glb, `threert-pages-${Date.now()}.glb`, 'model/gltf-binary')
    }
    onExportDone()
  }, [exportSignal, exportKind, pageCount, sceneKey, windVortex, turbulence, onExportDone])

  return (
    <div
      ref={hostRef}
      className="canvas-host relative h-full w-full overflow-hidden rounded-lg border border-border/80 bg-black"
    >
      <TelemetryHud
        sample={telemetry}
        threadMode={threadMode}
        frameHistory={histories.frame}
        simHistory={histories.sim}
        historyLength={histories.length}
        markers={histories.markers}
        paused={paused}
      />
    </div>
  )
}