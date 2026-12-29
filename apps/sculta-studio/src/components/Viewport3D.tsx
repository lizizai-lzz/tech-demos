import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { toArrayBuffer } from '@/lib/bytes'

interface Viewport3DProps {
  glb?: Uint8Array | null
  wireframe: boolean
  resetToken: number
}

export function Viewport3D({ glb, wireframe, resetToken }: Viewport3DProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer
    scene: THREE.Scene
    camera: THREE.PerspectiveCamera
    controls: OrbitControls
    model: THREE.Group | null
    frameId: number
  } | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xf4f4f5)

    const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 500)
    camera.position.set(2.8, 1.8, 2.8)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    host.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08

    const hemi = new THREE.HemisphereLight(0xffffff, 0x8d8d8d, 1.1)
    scene.add(hemi)
    const dir = new THREE.DirectionalLight(0xffffff, 1.25)
    dir.position.set(4, 6, 3)
    scene.add(dir)

    const grid = new THREE.GridHelper(10, 20, 0xd4d4d8, 0xe4e4e7)
    grid.position.y = -0.001
    scene.add(grid)

    const resize = () => {
      const { clientWidth, clientHeight } = host
      if (!clientWidth || !clientHeight) return
      camera.aspect = clientWidth / clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(clientWidth, clientHeight, false)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(host)

    let frameId = 0
    const frame = () => {
      if (!stateRef.current) return
      controls.update()
      renderer.render(scene, camera)
      frameId = requestAnimationFrame(frame)
      stateRef.current.frameId = frameId
    }

    stateRef.current = {
      renderer,
      scene,
      camera,
      controls,
      model: null,
      frameId: 0,
    }
    frame()

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frameId)
      controls.dispose()
      renderer.dispose()
      host.removeChild(renderer.domElement)
      stateRef.current = null
    }
  }, [])

  useEffect(() => {
    const state = stateRef.current
    if (!state || !glb?.length) return

    const loader = new GLTFLoader()
    const url = URL.createObjectURL(
      new Blob([toArrayBuffer(glb)], { type: 'model/gltf-binary' }),
    )
    let disposed = false

    loader.load(
      url,
      (gltf) => {
        URL.revokeObjectURL(url)
        if (disposed) return
        if (state.model) {
          state.scene.remove(state.model)
          state.model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.geometry.dispose()
              if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose())
              else child.material.dispose()
            }
          })
        }
        const model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const center = box.getCenter(new THREE.Vector3())
        const size = box.getSize(new THREE.Vector3())
        model.position.sub(center)
        const maxDim = Math.max(size.x, size.y, size.z, 0.001)
        const dist = maxDim * 2.2
        state.camera.position.set(dist, dist * 0.65, dist)
        state.controls.target.set(0, 0, 0)
        state.controls.update()
        state.model = model
        state.scene.add(model)
        applyWireframe(model, wireframe)
      },
      undefined,
      () => URL.revokeObjectURL(url),
    )

    return () => {
      disposed = true
    }
  }, [glb])

  useEffect(() => {
    const state = stateRef.current
    if (state?.model) applyWireframe(state.model, wireframe)
  }, [wireframe])

  useEffect(() => {
    const state = stateRef.current
    if (!state?.model) return
    const box = new THREE.Box3().setFromObject(state.model)
    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z, 0.001)
    const dist = maxDim * 2.2
    state.camera.position.set(dist, dist * 0.65, dist)
    state.controls.target.set(0, 0, 0)
    state.controls.update()
  }, [resetToken])

  return (
    <div
      ref={hostRef}
      className="relative h-full min-h-[280px] w-full overflow-hidden rounded-lg border border-border bg-muted/30"
    />
  )
}

function applyWireframe(root: THREE.Object3D, wireframe: boolean) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material]
      mats.forEach((mat) => {
        if ('wireframe' in mat) mat.wireframe = wireframe
      })
    }
  })
}