import type { LayerId, SpeedMultipliers } from "@/lib/parallax"
import { layerOffsetX, layerOffsetY, pointerParallax } from "@/lib/parallax"
import type { SceneTransition } from "@/lib/transitions"
import {
  doorPanelOffset,
  incomingClipPath,
  transitionT,
  wipeForegroundOffset,
} from "@/lib/transitions"
import {
  CoverMidTea,
  CoverNearBranch,
  CoverSceneBg,
  DoorPanel,
  FinaleMidTable,
  FinaleNearFrame,
  FinaleSceneBg,
  LiftAwning,
  PickMidWorker,
  PickNearLeaves,
  PickSceneBg,
  RoastMidWok,
  RoastNearTools,
  RoastSceneBg,
  TerraceMidPath,
  TerraceNearPost,
  TerraceSceneBg,
  WipeTrunk,
} from "@/scenes/layers"
import type { CSSProperties, ReactNode } from "react"

const SCENE_LAYERS = [
  { scene: CoverSceneBg, mid: CoverMidTea, near: CoverNearBranch },
  { scene: TerraceSceneBg, mid: TerraceMidPath, near: TerraceNearPost },
  { scene: PickSceneBg, mid: PickMidWorker, near: PickNearLeaves },
  { scene: RoastSceneBg, mid: RoastMidWok, near: RoastNearTools },
  { scene: FinaleSceneBg, mid: FinaleMidTable, near: FinaleNearFrame },
]

export interface SceneBeatProps {
  index: number
  p: number
  speeds: SpeedMultipliers
  pointer: { x: number; y: number }
  pointerEnabled: boolean
  layerVisible: Record<LayerId, boolean>
  explode: boolean
  incomingTransition: SceneTransition | null
  outgoingTransition: SceneTransition | null
  headline: ReactNode
  body: ReactNode
  coverTitle?: ReactNode
}

function layerTransform(
  layer: LayerId,
  p: number,
  speeds: SpeedMultipliers,
  pointer: { x: number; y: number },
  pointerEnabled: boolean,
  explode: boolean,
): string {
  const offY = layerOffsetY(p, layer, speeds)
  const offX = layerOffsetX(p, layer, speeds)
  const par = pointerParallax(layer, pointer.x, pointer.y, pointerEnabled)
  const explodePart =
    explode && layer === "scene"
      ? " scale(0.88) translate(-6%, 4%)"
      : explode && layer === "mid"
        ? " scale(0.92) translate(0%, -2%)"
        : explode && layer === "near"
          ? " scale(0.95) translate(8%, -6%)"
          : ""
  return `translate(${offX + par.x}%, ${offY + par.y}%)${explodePart}`
}

export function SceneBeat({
  index,
  p,
  speeds,
  pointer,
  pointerEnabled,
  layerVisible,
  explode,
  incomingTransition,
  outgoingTransition,
  headline,
  body,
  coverTitle,
}: SceneBeatProps) {
  const layers = SCENE_LAYERS[index]
  if (!layers) return null

  const enterT =
    incomingTransition &&
    transitionT(p, incomingTransition.wipeStart, incomingTransition.wipeEnd)
  const clip =
    enterT !== null && p <= incomingTransition!.wipeEnd
      ? incomingClipPath(incomingTransition!.kind, enterT)
      : undefined

  const outT =
    outgoingTransition &&
    transitionT(p, outgoingTransition.wipeStart, outgoingTransition.wipeEnd)

  const sceneStyle: CSSProperties = {
    clipPath: clip,
  }

  return (
    <div className="scene-beat absolute inset-0" style={sceneStyle}>
      {(["scene", "mid", "near"] as const).map((layer) => {
        const Svg =
          layer === "scene" ? layers.scene : layer === "mid" ? layers.mid : layers.near
        if (!layerVisible[layer]) return null
        return (
          <div
            key={layer}
            className={`parallax-layer layer-${layer}`}
            style={{
              transform: layerTransform(
                layer,
                p,
                speeds,
                pointer,
                pointerEnabled,
                explode,
              ),
            }}
            data-layer={layer}
          >
            <Svg className="h-full w-full object-cover" />
            {explode && (
              <span className="explode-label">
                {layer === "scene" ? "z-scene" : layer === "mid" ? "z-mid" : "z-near"}
              </span>
            )}
          </div>
        )
      })}

      {index === 0 && coverTitle}

      <div className="scene-copy">
        <h2>{headline}</h2>
        <p>{body}</p>
      </div>

      {outT !== null && outgoingTransition && (
        <TransitionOverlay kind={outgoingTransition.kind} t={outT} />
      )}
    </div>
  )
}

function TransitionOverlay({ kind, t }: { kind: SceneTransition["kind"]; t: number }) {
  const wipe = wipeForegroundOffset(kind, t)
  if (kind === "doors") {
    return (
      <div className="transition-overlay pointer-events-none absolute inset-0 z-40">
        <div
          className="absolute inset-y-0 left-0 w-1/2"
          style={{ transform: `translateX(${doorPanelOffset("left", t)}%)` }}
        >
          <DoorPanel side="left" className="h-full w-full" />
        </div>
        <div
          className="absolute inset-y-0 right-0 w-1/2"
          style={{ transform: `translateX(${doorPanelOffset("right", t)}%)` }}
        >
          <DoorPanel side="right" className="h-full w-full" />
        </div>
      </div>
    )
  }
  if (kind === "lift-top") {
    return (
      <div
        className="transition-overlay pointer-events-none absolute inset-x-0 top-0 z-40"
        style={{ transform: `translateY(${wipe.y}%)` }}
      >
        <LiftAwning className="h-auto w-full" />
      </div>
    )
  }
  const side = kind === "wipe-right" ? "left" : "right"
  return (
    <div
      className="transition-overlay pointer-events-none absolute inset-y-0 z-40 w-[28%]"
      style={{
        [side]: 0,
        transform: `translateX(${wipe.x}%)`,
      }}
    >
      <WipeTrunk side={side === "left" ? "left" : "right"} className="h-full w-full" />
    </div>
  )
}