import * as THREE from 'three'
import type { SceneDefinition } from './types'

const LIBRARY_BOUNDS = {
  minX: -9,
  maxX: 9,
  minY: 0.4,
  maxY: 9.5,
  minZ: -7,
  maxZ: 7,
}

function addBookshelf(
  scene: THREE.Scene,
  x: number,
  z: number,
  height: number,
  depth: number,
  wood: THREE.Material,
  bookColors: number[],
): void {
  const width = 1.2
  const sideGeo = new THREE.BoxGeometry(0.08, height, depth)
  const backGeo = new THREE.BoxGeometry(width, height, 0.06)
  const shelfGeo = new THREE.BoxGeometry(width, 0.05, depth)

  const left = new THREE.Mesh(sideGeo, wood)
  left.position.set(x - width / 2, height / 2, z)
  scene.add(left)
  const right = new THREE.Mesh(sideGeo, wood)
  right.position.set(x + width / 2, height / 2, z)
  scene.add(right)
  const back = new THREE.Mesh(backGeo, wood)
  back.position.set(x, height / 2, z - depth / 2 + 0.03)
  scene.add(back)

  const shelves = Math.floor(height / 0.55)
  for (let s = 0; s < shelves; s++) {
    const y = 0.35 + s * 0.55
    const plank = new THREE.Mesh(shelfGeo, wood)
    plank.position.set(x, y, z)
    scene.add(plank)
    for (let b = 0; b < 5; b++) {
      const bh = 0.25 + ((s + b) % 3) * 0.06
      const bw = 0.08
      const bd = depth * 0.55
      const bookMat = new THREE.MeshStandardMaterial({
        color: bookColors[(s + b) % bookColors.length],
        roughness: 0.8,
      })
      const book = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bookMat)
      book.position.set(x - 0.35 + b * 0.18, y + bh / 2 + 0.03, z + 0.05)
      scene.add(book)
    }
  }
}

function buildGreatLibrary(scene: THREE.Scene): void {
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xa67c52,
    roughness: 0.88,
    metalness: 0.05,
  })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), floorMat)
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3528, roughness: 0.85 })
  const palette = [0x8b3a2f, 0x2f4a6b, 0x3d6b4f, 0x6b4a2f, 0x5c3d6e]

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      addBookshelf(scene, -6 + col * 4, -4 + row * 4, 5.5 + (col % 2) * 1.2, 0.9, wood, palette)
    }
  }

  // 穹顶天窗框
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xd4c4a8,
    metalness: 0.2,
    roughness: 0.5,
  })
  const arch = new THREE.Mesh(new THREE.TorusGeometry(6, 0.15, 8, 48, Math.PI), frameMat)
  arch.rotation.x = Math.PI / 2
  arch.position.set(0, 8.5, 0)
  scene.add(arch)

  const skylight = new THREE.Mesh(
    new THREE.CircleGeometry(5.5, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff6e8 }),
  )
  skylight.rotation.x = -Math.PI / 2
  skylight.position.y = 9.2
  scene.add(skylight)

  const sun = new THREE.DirectionalLight(0xfff0d4, 2.4)
  sun.position.set(4, 16, 2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  scene.add(sun)

  const fill = new THREE.HemisphereLight(0xcad8ff, 0x5a4030, 0.45)
  scene.add(fill)

  // 体积光束暗示（半透明平面）
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff4d6,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  for (let i = -2; i <= 2; i++) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 9), beamMat)
    beam.position.set(i * 1.3, 4.5, 1.5)
    beam.rotation.set(-0.35, 0.15 * i, 0)
    scene.add(beam)
  }

  scene.fog = new THREE.FogExp2(0x1a1520, 0.028)
  scene.background = new THREE.Color(0x141018)
}

function buildAtrium(scene: THREE.Scene): void {
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xbfc5d0,
    roughness: 0.35,
    metalness: 0.15,
  })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), floorMat)
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xe8ebf0,
    roughness: 0.25,
    metalness: 0.1,
  })
  const positions = [
    [-5, -5],
    [5, -5],
    [-5, 5],
    [5, 5],
    [0, 0],
  ]
  for (const [px, pz] of positions) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 7.5, 24), pillarMat)
    pillar.position.set(px, 3.75, pz)
    pillar.castShadow = true
    scene.add(pillar)
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(7.5, 0.12, 12, 64),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x88aaff, emissiveIntensity: 0.35 }),
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = 7.8
  scene.add(ring)

  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(-6, 12, 4)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x88bbff, 0.9)
  rim.position.set(8, 6, -6)
  scene.add(rim)

  scene.fog = new THREE.Fog(0x0e1218, 14, 38)
  scene.background = new THREE.Color(0x0a0e14)
}

function buildGallery(scene: THREE.Scene): void {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 18),
    new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.9 }),
  )
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xf2f2f2,
    roughness: 0.4,
    metalness: 0.05,
  })
  for (let i = 0; i < 6; i++) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.06), frameMat)
    frame.position.set(-7.5 + i * 3, 3.2, -6.5)
    scene.add(frame)
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.3),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL((i * 0.13) % 1, 0.45, 0.55),
        roughness: 0.6,
        emissive: new THREE.Color().setHSL((i * 0.13) % 1, 0.5, 0.15),
      }),
    )
    art.position.set(-7.5 + i * 3, 3.2, -6.45)
    scene.add(art)
  }

  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.1, 1),
    new THREE.MeshStandardMaterial({
      color: 0xe8dcc8,
      metalness: 0.85,
      roughness: 0.18,
      emissive: 0x3a2a10,
      emissiveIntensity: 0.4,
    }),
  )
  orb.position.set(0, 2.2, 2)
  scene.add(orb)

  const spot = new THREE.SpotLight(0xfff5e8, 120, 30, Math.PI / 6, 0.4, 1)
  spot.position.set(0, 10, 4)
  spot.target.position.set(0, 0, 0)
  scene.add(spot)
  scene.add(spot.target)

  scene.fog = new THREE.FogExp2(0x12141a, 0.035)
  scene.background = new THREE.Color(0x08090c)
}

export const SCENE_CATALOG: Record<string, SceneDefinition> = {
  library: {
    kind: 'library',
    label: 'Great Library',
    description: '阳光斜射的大图书馆：天窗、书架与暖色地坪',
    bounds: LIBRARY_BOUNDS,
    build: buildGreatLibrary,
    cameraPosition: [0, 5.5, 14],
    lookAt: [0, 3.5, 0],
  },
  atrium: {
    kind: 'atrium',
    label: 'Procedural Atrium',
    description: '几何柱廊中庭与环形天光',
    bounds: {
      minX: -8,
      maxX: 8,
      minY: 0.5,
      maxY: 8,
      minZ: -8,
      maxZ: 8,
    },
    build: buildAtrium,
    cameraPosition: [10, 6, 10],
    lookAt: [0, 3, 0],
  },
  gallery: {
    kind: 'gallery',
    label: 'Kinetic Gallery',
    description: '悬浮画框与动力学穹顶焦点',
    bounds: {
      minX: -9,
      maxX: 9,
      minY: 0.4,
      maxY: 7.5,
      minZ: -5,
      maxZ: 8,
    },
    build: buildGallery,
    cameraPosition: [-8, 4.5, 12],
    lookAt: [0, 2.5, 0],
  },
}

export const DEFAULT_SCENE_KEY = 'library'