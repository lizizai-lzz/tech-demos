import { useEffect, useRef } from 'react'
import { NedoPlayground } from '@/sim/NedoPlayground'
import type { ClothPresetId, PlaygroundTelemetry, SceneKind, SoftPresetId } from '@/sim/types'

export interface SimViewportProps {
  scene: SceneKind
  clothPreset: ClothPresetId
  softPreset: SoftPresetId
  resetToken: number
  onTelemetry: (t: PlaygroundTelemetry) => void
}

export function SimViewport({
  scene,
  clothPreset,
  softPreset,
  resetToken,
  onTelemetry,
}: SimViewportProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const playgroundRef = useRef<NedoPlayground | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const pg = new NedoPlayground()
    playgroundRef.current = pg
    pg.setTelemetryListener(onTelemetry)
    void pg.mount(host).catch((err) => {
      console.error('仿真初始化失败', err)
    })
    return () => {
      pg.dispose()
      playgroundRef.current = null
    }
  }, [onTelemetry])

  useEffect(() => {
    void playgroundRef.current?.setSceneKind(scene)
  }, [scene])

  useEffect(() => {
    playgroundRef.current?.setClothPreset(clothPreset)
  }, [clothPreset])

  useEffect(() => {
    playgroundRef.current?.setSoftPreset(softPreset)
  }, [softPreset])

  useEffect(() => {
    if (resetToken > 0) playgroundRef.current?.reset()
  }, [resetToken])

  return <div ref={hostRef} className="absolute inset-0 min-h-[min(70vh,720px)]" />
}