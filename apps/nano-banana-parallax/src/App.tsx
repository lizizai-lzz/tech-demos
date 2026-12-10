import { AboutDialog } from "@/components/AboutDialog"
import { InspectPanel } from "@/components/InspectPanel"
import { SceneBeat } from "@/components/SceneBeat"
import { SCENE_COPY } from "@/data/copy"
import { useScrollStage } from "@/hooks/useScrollStage"
import type { LayerId } from "@/lib/parallax"
import { layerOffsetY } from "@/lib/parallax"
import { parseQaFlags } from "@/lib/qa"
import { sceneAtProgress } from "@/lib/scenes"
import {
  isIncomingSceneActive,
  isSceneVisible,
  TRANSITIONS,
  transitionForIncomingScene,
} from "@/lib/transitions"
import { useMemo, useState } from "react"

const qa = parseQaFlags(window.location.search)

export default function App() {
  const {
    p,
    speeds,
    setSpeeds,
    pointer,
    pointerEnabled,
    spacerRef,
    scrollSpacerStyle,
    scrollToTop,
  } = useScrollStage(qa)

  const [inspectOpen, setInspectOpen] = useState(qa.inspect)
  const [explode, setExplode] = useState(false)
  const [layerVisible, setLayerVisible] = useState<Record<LayerId, boolean>>({
    scene: true,
    mid: true,
    near: true,
  })

  const currentScene = sceneAtProgress(p)
  const chromeVisible = p > 0.008

  const coverTitleOpacity = Math.max(0, 1 - p * 6)

  const scenes = useMemo(() => {
    return SCENE_COPY.map((copy, index) => {
      if (!isSceneVisible(index, p)) return null
      if (!isIncomingSceneActive(index, p)) return null
      const incoming = transitionForIncomingScene(index)
      const outgoing = TRANSITIONS.find((t) => t.from === index) ?? null
      return (
        <SceneBeat
          key={index}
          index={index}
          p={p}
          speeds={speeds}
          pointer={pointer}
          pointerEnabled={pointerEnabled}
          layerVisible={layerVisible}
          explode={explode}
          incomingTransition={incoming}
          outgoingTransition={outgoing}
          headline={copy.headline}
          body={copy.body}
          coverTitle={
            index === 0 ? (
              <div
                className="cover-title"
                style={{
                  opacity: coverTitleOpacity,
                  transform: `translateY(${layerOffsetY(p, "mid", speeds) * 0.35}%)`,
                }}
              >
                山间晨雾
              </div>
            ) : undefined
          }
        />
      )
    })
  }, [
    p,
    speeds,
    pointer,
    pointerEnabled,
    layerVisible,
    explode,
    coverTitleOpacity,
  ])

  return (
    <>
      <div id="stage" className="stage-root">
        <div className="overscan-frame">
          <div className="aspect-stage">{scenes}</div>
        </div>

        <header
          className="chrome-header"
          data-visible={chromeVisible ? "true" : "false"}
          inert={!chromeVisible}
        >
          <button type="button" className="chrome-wordmark" onClick={scrollToTop}>
            雾山茶叙
          </button>
          <AboutDialog />
        </header>

        {p > 0.92 && (
          <div className="finale-cta">
            <button
              type="button"
              className="finale-btn"
              onClick={() => document.querySelector<HTMLDialogElement>(".about-dialog")?.showModal()}
            >
              了解舞台规则
            </button>
          </div>
        )}
      </div>

      <div ref={spacerRef} id="scroll-spacer" style={scrollSpacerStyle} aria-hidden />

      <footer className="site-footer">
        自研演示 · 遵循 Google nano-banana-parallax 舞台规则 · 图层为原创 SVG，非 Nano Banana 3 输出
      </footer>

      <InspectPanel
        open={inspectOpen}
        onToggle={() => setInspectOpen((o) => !o)}
        p={p}
        sceneName={currentScene.name}
        speeds={speeds}
        onSpeedsChange={setSpeeds}
        layerVisible={layerVisible}
        onLayerVisibleChange={(layer, value) =>
          setLayerVisible((prev) => ({ ...prev, [layer]: value }))
        }
        explode={explode}
        onExplodeChange={setExplode}
      />
    </>
  )
}