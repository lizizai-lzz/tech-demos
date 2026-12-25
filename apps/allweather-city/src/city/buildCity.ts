import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  facadeStyleForHeight,
  facadeUniform,
  getFacadeMaterial,
  setFacadeAttrs,
} from '@/lib/facade-material'
import { createHeroGroup, heroFocus } from '@/lib/heroes'
import { onWater, waterRingsXZ } from '@/lib/water-mask'
import type { CityData, Vec2 } from '@/lib/types'

const LAND = '#e6e1d8'
const GREENS = [new THREE.Color('#1f7a3a'), new THREE.Color('#3ea85a'), new THREE.Color('#67c36e')]

function sampleHeight(data: CityData, x: number, z: number) {
  const { gridSize, extentM, terrainHeights, minTerrain, maxTerrain } = data
  const half = extentM / 2
  if (x < -half || x > half || z < -half || z > half) return 0
  const fx = x / extentM + 0.5
  const fy = z / extentM + 0.5
  const gx = Math.min(gridSize - 1, Math.max(0, Math.round(fx * (gridSize - 1))))
  const gy = Math.min(gridSize - 1, Math.max(0, Math.round(fy * (gridSize - 1))))
  const h = terrainHeights[gy * gridSize + gx] ?? minTerrain
  const range = Math.max(8, maxTerrain - minTerrain)
  return ((h - minTerrain) / range) * 8
}

function ringToShape(ring: Vec2[]) {
  const shape = new THREE.Shape()
  if (ring.length < 3) return shape
  shape.moveTo(ring[0][0], -ring[0][1])
  for (let i = 1; i < ring.length; i++) shape.lineTo(ring[i][0], -ring[i][1])
  shape.closePath()
  return shape
}

function spiralTrees(rings: Vec2[][]) {
  const extra: [number, number, number][] = []
  let s = 42
  for (let i = 0; i < 700; i++) {
    s = (s * 16807 + 11) % 2147483647
    const a = i * 2.399963
    const r = 40 + (s % 1200)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r * 0.92
    if (Math.hypot(x, z) < 24) continue
    if (onWater(x, z, rings)) continue
    extra.push([x, z, 1])
  }
  return extra
}

function buildGround(data: CityData) {
  const seg = 64
  const g = new THREE.PlaneGeometry(data.extentM, data.extentM, seg, seg)
  const pos = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    pos.setZ(i, sampleHeight(data, x, -y))
  }
  g.rotateX(-Math.PI / 2)
  pos.needsUpdate = true
  g.computeVertexNormals()
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ color: LAND, roughness: 0.94, metalness: 0 }),
  )
  mesh.receiveShadow = true
  return mesh
}

function buildBuildings(data: CityData) {
  const mat = getFacadeMaterial()
  const chunk: THREE.BufferGeometry[] = []
  const meshes: THREE.Mesh[] = []
  const flush = () => {
    if (!chunk.length) return
    const merged = mergeGeometries(chunk, false)
    chunk.forEach((geo) => geo.dispose())
    chunk.length = 0
    if (!merged) return
    const mesh = new THREE.Mesh(merged, mat)
    mesh.castShadow = true
    mesh.receiveShadow = true
    meshes.push(mesh)
  }
  for (const b of data.buildings) {
    if (b.ring.length < 3) continue
    const shape = ringToShape(b.ring)
    const geo = new THREE.ExtrudeGeometry(shape, { depth: b.height, bevelEnabled: false })
    geo.rotateX(-Math.PI / 2)
    const floors = b.levels > 0 ? b.levels : Math.max(1, Math.round(b.height / 3.5))
    setFacadeAttrs(geo, floors, facadeStyleForHeight(b.height, b.facade))
    chunk.push(geo)
    if (chunk.length >= 350) flush()
  }
  flush()
  return meshes
}

function buildWater(data: CityData) {
  const mat = new THREE.MeshStandardMaterial({ color: '#bfe0f0', roughness: 0.55, metalness: 0.02 })
  return waterRingsXZ(data).map((ring) => {
    const geo = new THREE.ShapeGeometry(ringToShape(ring))
    geo.rotateX(-Math.PI / 2)
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.y = 9
    mesh.receiveShadow = true
    return mesh
  })
}

function buildTrees(data: CityData) {
  const rings = waterRingsXZ(data)
  const kept = data.trees
    .filter(([x, z]) => !onWater(x, z, rings))
    .map(([x, z]) => [x, z, 0] as [number, number, number])
  const points = [...kept, ...spiralTrees(rings)].slice(0, 3800)
  if (!points.length) return null
  const geo = new THREE.IcosahedronGeometry(1, 1)
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 })
  const mesh = new THREE.InstancedMesh(geo, mat, points.length)
  mesh.receiveShadow = true
  const dummy = new THREE.Object3D()
  points.forEach(([x, z, kind], i) => {
    const park = kind < 0.5
    const s = park ? 16 + (i % 4) * 3.2 : 8 + (i % 3) * 1.6
    dummy.position.set(x, s * 0.45, z)
    dummy.scale.set(s * 1.15, s * 0.8, s)
    dummy.rotation.set(0, (i % 7) * 0.4, 0)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    mesh.setColorAt(i, GREENS[i % GREENS.length])
  })
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  return mesh
}

export type CityWorld = ReturnType<typeof createCityWorld>

export function createCityWorld(
  scene: THREE.Scene,
  data: CityData,
  renderer: THREE.WebGLRenderer,
) {
  const group = new THREE.Group()
  scene.add(group)

  const focus = heroFocus(data.id, data.center.lng, data.center.lat)
  const lookY = 80

  const ambient = new THREE.AmbientLight(0xfff3e4, 0.42)
  const hemi = new THREE.HemisphereLight(0xd5e7f8, 0x6f8f62, 0.34)
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.7)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.04
  const fill = new THREE.DirectionalLight(0xd7e4f2, 0.16)
  fill.position.set(-800, 300, -400)

  scene.add(ambient, hemi, sun, fill)
  group.add(buildGround(data), ...buildBuildings(data), ...buildWater(data))
  const trees = buildTrees(data)
  if (trees) group.add(trees)
  group.add(createHeroGroup(data.id, data.center.lng, data.center.lat))

  const sunOffset = new THREE.Vector3()
  const look = new THREE.Vector3()

  return {
    data,
    focus,
    groundAt(x: number, z: number) {
      return sampleHeight(data, x, z)
    },
    place(_theme: string, camera: THREE.PerspectiveCamera, yaw: number, eye = 580) {
      const plateDist = 1200
      camera.position.set(
        focus.x + Math.sin(yaw) * plateDist,
        eye,
        focus.z + Math.cos(yaw) * plateDist,
      )
      camera.lookAt(focus.x, lookY, focus.z)
    },
    update(state: {
      sun: THREE.Vector3
      moon: THREE.Vector3
      night: number
      sunlight: number
      moonlight: number
      tint: THREE.Color
      horizon: THREE.Color
      ambient: number
    }) {
      look.set(focus.x, lookY, focus.z)
      const dir = state.night > 0.7 ? state.moon : state.sun
      sunOffset.copy(dir).normalize().multiplyScalar(-1600)
      sun.position.copy(look).add(sunOffset)
      sun.target.position.copy(look)
      sun.target.updateMatrixWorld()
      sun.intensity = Math.max(0.2, state.sunlight * 2.4)
      sun.color.copy(state.tint)
      ambient.intensity = Math.max(0.08, state.ambient * 0.75)
      const sh = sun.shadow.camera
      const span = 1600
      sh.left = -span
      sh.right = span
      sh.top = span
      sh.bottom = -span
      sh.near = 400
      sh.far = 3200
      sh.updateProjectionMatrix()
    },
    frame(camera: THREE.Camera, _state: unknown) {
      renderer.render(scene, camera)
    },
    setFacadeReveal(v: number) {
      facadeUniform.value = v
    },
    reset() {},
    dispose() {
      group.removeFromParent()
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          const m = obj.material
          if (Array.isArray(m)) m.forEach((x) => x.dispose())
          else if (m !== getFacadeMaterial()) m.dispose()
        }
      })
      ambient.removeFromParent()
      hemi.removeFromParent()
      sun.removeFromParent()
      fill.removeFromParent()
    },
  }
}