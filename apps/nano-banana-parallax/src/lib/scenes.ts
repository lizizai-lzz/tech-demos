export const SCENE_COUNT = 5

export const SCENES = [
  { id: "cover", name: "雾起山间", enter: 0, exit: 0.2 },
  { id: "terrace", name: "梯田初阳", enter: 0.14, exit: 0.42 },
  { id: "picking", name: "指尖采青", enter: 0.36, exit: 0.64 },
  { id: "roasting", name: "灶火焙香", enter: 0.58, exit: 0.86 },
  { id: "finale", name: "一盏归静", enter: 0.8, exit: 1 },
] as const

export type SceneId = (typeof SCENES)[number]["id"]

export function sceneAtProgress(p: number): (typeof SCENES)[number] {
  const clamped = Math.min(1, Math.max(0, p))
  for (let i = SCENES.length - 1; i >= 0; i--) {
    if (clamped >= SCENES[i].enter) return SCENES[i]
  }
  return SCENES[0]
}

export function sceneIndexAtProgress(p: number): number {
  const s = sceneAtProgress(p)
  return SCENES.findIndex((x) => x.id === s.id)
}