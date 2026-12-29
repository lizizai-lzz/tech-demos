import type { LayerFootprint } from '@/lib/alignment'

export const HEAD_PIVOT = { x: 180, y: 155 }

export type LayerId =
  | 'hairBack'
  | 'body'
  | 'neck'
  | 'face'
  | 'eyeWhiteL'
  | 'eyeWhiteR'
  | 'pupilL'
  | 'pupilR'
  | 'eyelidL'
  | 'eyelidR'
  | 'browL'
  | 'browR'
  | 'mouthClosed'
  | 'mouthOpen'
  | 'cheekL'
  | 'cheekR'
  | 'hairFront'
  | 'ahoge'
  | 'bow'

export type CharacterLayer = {
  id: LayerId
  name: string
  z: number
  footprint: Omit<LayerFootprint, 'id'>
  /** 脸部被头发遮挡、补全前的缺口区域（仅演示） */
  inpaintPatch?: { x: number; y: number; w: number; h: number }
}

export const CHARACTER_LAYERS: CharacterLayer[] = [
  {
    id: 'hairBack',
    name: '后发',
    z: 0,
    footprint: { x: 88, y: 38, w: 184, h: 200, misalignX: -3, misalignY: -5 },
  },
  {
    id: 'body',
    name: '身体',
    z: 1,
    footprint: { x: 108, y: 248, w: 144, h: 220, misalignX: 5, misalignY: -2 },
  },
  {
    id: 'neck',
    name: '脖子',
    z: 2,
    footprint: { x: 155, y: 210, w: 50, h: 55, misalignX: -2, misalignY: 3 },
  },
  {
    id: 'face',
    name: '脸',
    z: 3,
    footprint: { x: 118, y: 88, w: 124, h: 132, misalignX: -4, misalignY: 2 },
    inpaintPatch: { x: 118, y: 88, w: 124, h: 42 },
  },
  {
    id: 'cheekL',
    name: '左腮红',
    z: 4,
    footprint: { x: 128, y: 165, w: 28, h: 18, misalignX: 1, misalignY: -1 },
  },
  {
    id: 'cheekR',
    name: '右腮红',
    z: 4,
    footprint: { x: 204, y: 165, w: 28, h: 18, misalignX: -1, misalignY: 1 },
  },
  {
    id: 'eyeWhiteL',
    name: '左眼白',
    z: 5,
    footprint: { x: 138, y: 128, w: 32, h: 22, misalignX: 2, misalignY: -2 },
  },
  {
    id: 'eyeWhiteR',
    name: '右眼白',
    z: 5,
    footprint: { x: 190, y: 128, w: 32, h: 22, misalignX: -2, misalignY: 2 },
  },
  {
    id: 'pupilL',
    name: '左瞳孔',
    z: 6,
    footprint: { x: 148, y: 133, w: 14, h: 14, misalignX: 3, misalignY: 1 },
  },
  {
    id: 'pupilR',
    name: '右瞳孔',
    z: 6,
    footprint: { x: 198, y: 133, w: 14, h: 14, misalignX: -3, misalignY: -1 },
  },
  {
    id: 'eyelidL',
    name: '左上眼睑',
    z: 7,
    footprint: { x: 136, y: 122, w: 36, h: 18, misalignX: 1, misalignY: 2 },
  },
  {
    id: 'eyelidR',
    name: '右上眼睑',
    z: 7,
    footprint: { x: 188, y: 122, w: 36, h: 18, misalignX: -1, misalignY: -2 },
  },
  {
    id: 'browL',
    name: '左眉',
    z: 8,
    footprint: { x: 135, y: 112, w: 38, h: 12, misalignX: 2, misalignY: 0 },
  },
  {
    id: 'browR',
    name: '右眉',
    z: 8,
    footprint: { x: 187, y: 112, w: 38, h: 12, misalignX: -2, misalignY: 0 },
  },
  {
    id: 'mouthClosed',
    name: '嘴（闭合）',
    z: 9,
    footprint: { x: 158, y: 188, w: 44, h: 14, misalignX: 0, misalignY: 3 },
  },
  {
    id: 'mouthOpen',
    name: '嘴（张开）',
    z: 9,
    footprint: { x: 154, y: 182, w: 52, h: 28, misalignX: 0, misalignY: 3 },
  },
  {
    id: 'hairFront',
    name: '前发',
    z: 10,
    footprint: { x: 98, y: 52, w: 164, h: 110, misalignX: 4, misalignY: 3 },
  },
  {
    id: 'ahoge',
    name: '呆毛',
    z: 11,
    footprint: { x: 168, y: 28, w: 24, h: 40, misalignX: -2, misalignY: 5 },
  },
  {
    id: 'bow',
    name: '领结配饰',
    z: 12,
    footprint: { x: 148, y: 228, w: 64, h: 36, misalignX: 3, misalignY: -2 },
  },
]

export function footprintsForAlignment(): LayerFootprint[] {
  return CHARACTER_LAYERS.map((l) => ({
    id: l.id,
    ...l.footprint,
  }))
}