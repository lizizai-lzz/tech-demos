export type TransitionKind = "wipe-left" | "wipe-right" | "doors" | "lift-top"

export interface SceneTransition {
  from: number
  to: number
  wipeStart: number
  wipeEnd: number
  kind: TransitionKind
}

/** 幕间转场窗口，与上游 skill QA 示例一致 */
export const TRANSITIONS: SceneTransition[] = [
  { from: 0, to: 1, wipeStart: 0.14, wipeEnd: 0.2, kind: "wipe-right" },
  { from: 1, to: 2, wipeStart: 0.36, wipeEnd: 0.42, kind: "wipe-left" },
  { from: 2, to: 3, wipeStart: 0.58, wipeEnd: 0.64, kind: "doors" },
  { from: 3, to: 4, wipeStart: 0.8, wipeEnd: 0.86, kind: "lift-top" },
]

export function transitionT(
  p: number,
  wipeStart: number,
  wipeEnd: number,
): number | null {
  if (p < wipeStart || p > wipeEnd) return null
  const span = wipeEnd - wipeStart
  if (span <= 0) return null
  return (p - wipeStart) / span
}

export function transitionForIncomingScene(sceneIndex: number): SceneTransition | null {
  if (sceneIndex <= 0) return null
  return TRANSITIONS.find((t) => t.to === sceneIndex) ?? null
}

/**
 * 进入幕仅在擦除窗口开始后激活（零预激活 padding）。
 */
export function isIncomingSceneActive(sceneIndex: number, p: number): boolean {
  const tr = transitionForIncomingScene(sceneIndex)
  if (!tr) return true
  return p >= tr.wipeStart
}

export function isSceneVisible(sceneIndex: number, p: number): boolean {
  const sceneEnter =
    sceneIndex === 0 ? 0 : (TRANSITIONS.find((t) => t.to === sceneIndex)?.wipeStart ?? 0)
  const sceneExit =
    sceneIndex === TRANSITIONS.length
      ? 1
      : (TRANSITIONS.find((t) => t.from === sceneIndex)?.wipeEnd ?? 1)
  if (p < sceneEnter) return false
  if (p > sceneExit) return false
  return true
}

export function wipeForegroundOffset(
  kind: TransitionKind,
  t: number,
): { x: number; y: number } {
  const oneWay = Math.min(1, Math.max(0, t))
  switch (kind) {
    case "wipe-right":
      return { x: -120 + oneWay * 240, y: 0 }
    case "wipe-left":
      return { x: 120 - oneWay * 240, y: 0 }
    case "doors":
      return { x: 0, y: 0 }
    case "lift-top":
      return { x: 0, y: -110 + oneWay * 220 }
  }
}

export function incomingClipPath(
  kind: TransitionKind,
  t: number,
): string | undefined {
  const u = Math.min(1, Math.max(0, t))
  switch (kind) {
    case "wipe-right":
      return `inset(0 ${(1 - u) * 100}% 0 0)`
    case "wipe-left":
      return `inset(0 0 0 ${(1 - u) * 100}%)`
    case "doors": {
      const half = (1 - u) * 50
      return `polygon(${half}% 0, ${100 - half}% 0, ${100 - half}% 100%, ${half}% 100%)`
    }
    case "lift-top":
      return `inset(${(1 - u) * 100}% 0 0 0)`
    default:
      return undefined
  }
}

export function doorPanelOffset(side: "left" | "right", t: number): number {
  const u = Math.min(1, Math.max(0, t))
  const closed = u < 0.45 ? u / 0.45 : 1
  const open = u > 0.55 ? (u - 0.55) / 0.45 : 0
  const move = closed * 50 + open * 55
  return side === "left" ? -move : move
}