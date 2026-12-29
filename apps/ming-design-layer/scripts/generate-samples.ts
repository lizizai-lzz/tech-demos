/**
 * 生成本 demo 原创样张与 RGBA 图层（运行一次即可，产物在 public/samples）。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { PNG } from 'pngjs'
import {
  compositeLayers,
  createEmptyBuffer,
  fillCircle,
  fillRect,
  type Rgba,
} from '../src/lib/composite'

const ROOT = path.join(import.meta.dir, '../public/samples')

const W_DESIGN = 480
const H_DESIGN = 360
const W_CHAR = 480
const H_CHAR = 480
const W_BBOX = 480
const H_BBOX = 360

function writePng(dir: string, name: string, data: Uint8ClampedArray, w: number, h: number) {
  const png = new PNG({ width: w, height: h })
  png.data = Buffer.from(data)
  writeFileSync(path.join(dir, name), PNG.sync.write(png))
}

function buildDesignPoster() {
  const dir = path.join(ROOT, 'design-poster')
  mkdirSync(dir, { recursive: true })

  const background = createEmptyBuffer(W_DESIGN, H_DESIGN)
  fillRect(background, W_DESIGN, H_DESIGN, 0, 0, W_DESIGN, H_DESIGN, [38, 56, 120, 255])
  fillRect(background, W_DESIGN, H_DESIGN, 40, 280, W_DESIGN - 80, 60, [52, 72, 140, 255])

  const ornaments = createEmptyBuffer(W_DESIGN, H_DESIGN)
  fillCircle(ornaments, W_DESIGN, H_DESIGN, 70, 70, 36, [255, 210, 80, 230])
  fillCircle(ornaments, W_DESIGN, H_DESIGN, W_DESIGN - 70, 70, 28, [255, 120, 160, 210])
  fillRect(ornaments, W_DESIGN, H_DESIGN, 24, 24, 80, 8, [255, 255, 255, 180])

  const title = createEmptyBuffer(W_DESIGN, H_DESIGN)
  fillRect(title, W_DESIGN, H_DESIGN, 90, 48, 300, 72, [0, 196, 196, 255])
  fillRect(title, W_DESIGN, H_DESIGN, 110, 68, 220, 16, [255, 255, 255, 240])
  fillRect(title, W_DESIGN, H_DESIGN, 110, 92, 160, 10, [255, 255, 255, 200])

  const subject = createEmptyBuffer(W_DESIGN, H_DESIGN)
  fillRect(subject, W_DESIGN, H_DESIGN, 300, 130, 120, 160, [255, 140, 60, 255])
  fillCircle(subject, W_DESIGN, H_DESIGN, 360, 110, 42, [255, 200, 140, 255])
  fillRect(subject, W_DESIGN, H_DESIGN, 318, 200, 24, 70, [240, 100, 40, 255])
  fillRect(subject, W_DESIGN, H_DESIGN, 378, 200, 24, 70, [240, 100, 40, 255])

  const layers = [
    { id: 'bg', name: '背景', file: '01-background.png', data: background },
    { id: 'orn', name: '装饰', file: '02-ornaments.png', data: ornaments },
    { id: 'title', name: '标题区', file: '03-title.png', data: title },
    { id: 'subj', name: '主体', file: '04-subject.png', data: subject },
  ]

  for (const l of layers) {
    writePng(dir, l.file, l.data, W_DESIGN, H_DESIGN)
  }
  const composite = compositeLayers(
    layers.map((l) => l.data),
    W_DESIGN,
    H_DESIGN,
  )
  writePng(dir, 'original.png', composite, W_DESIGN, H_DESIGN)

  const manifest = {
    id: 'design-poster',
    mode: 'design',
    title: '海报排版拆层',
    description: '一般设计拆层：背景、装饰、标题、主体',
    width: W_DESIGN,
    height: H_DESIGN,
    original: 'original.png',
    layers: layers.map(({ id, name, file }) => ({
      id,
      name,
      file,
      defaultVisible: true,
    })),
  }
  writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2))
}

function layer(w: number, h: number, draw: (buf: Uint8ClampedArray) => void) {
  const buf = createEmptyBuffer(w, h)
  draw(buf)
  return buf
}

function buildCharacter() {
  const dir = path.join(ROOT, 'character-rig')
  mkdirSync(dir, { recursive: true })

  const specs: { id: string; name: string; file: string; data: Uint8ClampedArray }[] = [
    {
      id: 'bg',
      name: '背景',
      file: '01-background.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillRect(b, W_CHAR, H_CHAR, 0, 0, W_CHAR, H_CHAR, [236, 240, 248, 255])
        fillRect(b, W_CHAR, H_CHAR, 0, H_CHAR - 80, W_CHAR, 80, [210, 218, 232, 255])
      }),
    },
    {
      id: 'shadow',
      name: '脚下阴影',
      file: '02-shadow.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillCircle(b, W_CHAR, H_CHAR, 240, 430, 70, [0, 0, 0, 55])
      }),
    },
    {
      id: 'legs',
      name: '腿部',
      file: '03-legs.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillRect(b, W_CHAR, H_CHAR, 200, 320, 36, 100, [60, 70, 120, 255])
        fillRect(b, W_CHAR, H_CHAR, 244, 320, 36, 100, [60, 70, 120, 255])
      }),
    },
    {
      id: 'garment',
      name: '服装',
      file: '04-garment.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillRect(b, W_CHAR, H_CHAR, 175, 210, 130, 130, [90, 160, 220, 255])
        fillRect(b, W_CHAR, H_CHAR, 155, 230, 30, 90, [90, 160, 220, 255])
        fillRect(b, W_CHAR, H_CHAR, 295, 230, 30, 90, [90, 160, 220, 255])
      }),
    },
    {
      id: 'arm-l',
      name: '左臂',
      file: '05-arm-left.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillRect(b, W_CHAR, H_CHAR, 130, 240, 28, 85, [255, 190, 150, 255])
      }),
    },
    {
      id: 'arm-r',
      name: '右臂',
      file: '06-arm-right.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillRect(b, W_CHAR, H_CHAR, 322, 240, 28, 85, [255, 190, 150, 255])
      }),
    },
    {
      id: 'face',
      name: '五官',
      file: '07-face.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillCircle(b, W_CHAR, H_CHAR, 240, 175, 58, [255, 210, 170, 255])
        fillCircle(b, W_CHAR, H_CHAR, 218, 168, 8, [40, 40, 50, 255])
        fillCircle(b, W_CHAR, H_CHAR, 262, 168, 8, [40, 40, 50, 255])
        fillRect(b, W_CHAR, H_CHAR, 228, 188, 24, 6, [200, 80, 90, 255])
      }),
    },
    {
      id: 'hair',
      name: '头发',
      file: '08-hair.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillCircle(b, W_CHAR, H_CHAR, 240, 140, 62, [50, 40, 80, 255])
        fillRect(b, W_CHAR, H_CHAR, 195, 120, 90, 40, [50, 40, 80, 255])
      }),
    },
    {
      id: 'hat',
      name: '头饰',
      file: '09-headwear.png',
      data: layer(W_CHAR, H_CHAR, (b) => {
        fillRect(b, W_CHAR, H_CHAR, 180, 88, 120, 28, [220, 60, 80, 255])
        fillRect(b, W_CHAR, H_CHAR, 200, 70, 80, 24, [220, 60, 80, 255])
      }),
    },
  ]

  for (const s of specs) writePng(dir, s.file, s.data, W_CHAR, H_CHAR)
  const composite = compositeLayers(
    specs.map((s) => s.data),
    W_CHAR,
    H_CHAR,
  )
  writePng(dir, 'original.png', composite, W_CHAR, H_CHAR)

  writeFileSync(
    path.join(dir, 'manifest.json'),
    JSON.stringify(
      {
        id: 'character-rig',
        mode: 'character',
        title: '角色绑定拆层',
        description: '按语义与遮挡顺序：背景 → 阴影 → 肢体 → 服装 → 五官 → 头发 → 头饰',
        width: W_CHAR,
        height: H_CHAR,
        original: 'original.png',
        layers: specs.map(({ id, name, file }) => ({
          id,
          name,
          file,
          defaultVisible: true,
        })),
      },
      null,
      2,
    ),
  )
}

function buildBboxScene() {
  const dir = path.join(ROOT, 'bbox-scene')
  mkdirSync(dir, { recursive: true })

  const lampColor: Rgba = [255, 220, 80, 255]
  const mugColor: Rgba = [80, 180, 200, 255]

  const background = layer(W_BBOX, H_BBOX, (b) => {
    fillRect(b, W_BBOX, H_BBOX, 0, 0, W_BBOX, H_BBOX, [245, 242, 235, 255])
    fillRect(b, W_BBOX, H_BBOX, 0, H_BBOX - 50, W_BBOX, 50, [220, 215, 205, 255])
  })

  const plant = layer(W_BBOX, H_BBOX, (b) => {
    fillRect(b, W_BBOX, H_BBOX, 60, 200, 50, 90, [120, 160, 90, 255])
    fillCircle(b, W_BBOX, H_BBOX, 85, 170, 45, [70, 140, 70, 255])
  })

  const lamp = layer(W_BBOX, H_BBOX, (b) => {
    fillRect(b, W_BBOX, H_BBOX, 198, 120, 84, 180, lampColor)
    fillCircle(b, W_BBOX, H_BBOX, 240, 100, 50, [255, 240, 150, 255])
  })

  const mug = layer(W_BBOX, H_BBOX, (b) => {
    fillRect(b, W_BBOX, H_BBOX, 340, 210, 70, 80, mugColor)
    fillRect(b, W_BBOX, H_BBOX, 400, 230, 18, 40, [200, 200, 200, 255])
  })

  const extractLamp = layer(W_BBOX, H_BBOX, (b) => {
    fillRect(b, W_BBOX, H_BBOX, 198, 120, 84, 180, lampColor)
    fillCircle(b, W_BBOX, H_BBOX, 240, 100, 50, [255, 240, 150, 255])
  })

  const extractMug = layer(W_BBOX, H_BBOX, (b) => {
    fillRect(b, W_BBOX, H_BBOX, 340, 210, 70, 80, mugColor)
    fillRect(b, W_BBOX, H_BBOX, 400, 230, 18, 40, [200, 200, 200, 255])
  })

  const sceneLayers = [
    { id: 'bg', name: '背景', file: '01-background.png', data: background },
    { id: 'plant', name: '绿植', file: '02-plant.png', data: plant },
    { id: 'lamp', name: '台灯（全场景）', file: '03-lamp.png', data: lamp },
    { id: 'mug', name: '马克杯（全场景）', file: '04-mug.png', data: mug },
  ]

  for (const l of sceneLayers) writePng(dir, l.file, l.data, W_BBOX, H_BBOX)
  writePng(dir, 'extract-lamp.png', extractLamp, W_BBOX, H_BBOX)
  writePng(dir, 'extract-mug.png', extractMug, W_BBOX, H_BBOX)

  const composite = compositeLayers(
    sceneLayers.map((l) => l.data),
    W_BBOX,
    H_BBOX,
  )
  writePng(dir, 'original.png', composite, W_BBOX, H_BBOX)

  const lampBox: [number, number, number, number] = [400, 260, 610, 860]
  const mugBox: [number, number, number, number] = [700, 560, 870, 820]

  const manifest = {
    id: 'bbox-scene',
    mode: 'bbox',
    title: '框选提取（0–999 xyxy）',
    description: '点选预置归一化框，展示预计算的 RGBA 提取层',
    width: W_BBOX,
    height: H_BBOX,
    original: 'original.png',
    layers: [
      ...sceneLayers.map(({ id, name, file }) => ({
        id,
        name,
        file,
        defaultVisible: true,
      })),
      {
        id: 'extract-lamp',
        name: '提取 · 台灯',
        file: 'extract-lamp.png',
        defaultVisible: false,
      },
      {
        id: 'extract-mug',
        name: '提取 · 马克杯',
        file: 'extract-mug.png',
        defaultVisible: false,
      },
    ],
    bboxes: [
      {
        id: 'lamp',
        label: '台灯',
        xyxy: lampBox,
        extractLayerId: 'extract-lamp',
        hideLayerIds: ['lamp'],
      },
      {
        id: 'mug',
        label: '马克杯',
        xyxy: mugBox,
        extractLayerId: 'extract-mug',
        hideLayerIds: ['mug'],
      },
    ],
  }
  writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2))
}

function writeManifestsModule(manifests: object[]) {
  const out = path.join(import.meta.dir, '../src/data/manifests.generated.ts')
  writeFileSync(
    out,
    `/* 由 scripts/generate-samples.ts 生成，请勿手改 */\nimport type { SampleManifest } from './types'\n\nexport const GENERATED_MANIFESTS: SampleManifest[] = ${JSON.stringify(manifests, null, 2)} as SampleManifest[]\n`,
  )
}

mkdirSync(ROOT, { recursive: true })
buildDesignPoster()
buildCharacter()
buildBboxScene()

const manifests = [
  JSON.parse(
    readFileSync(path.join(ROOT, 'design-poster/manifest.json'), 'utf8'),
  ),
  JSON.parse(
    readFileSync(path.join(ROOT, 'character-rig/manifest.json'), 'utf8'),
  ),
  JSON.parse(
    readFileSync(path.join(ROOT, 'bbox-scene/manifest.json'), 'utf8'),
  ),
]
writeManifestsModule(manifests)
console.log('已生成 public/samples 三套样张')