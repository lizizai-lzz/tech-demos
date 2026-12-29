import { useEffect, useRef } from 'react'
import { FireLabScene, type LabRuntimeStatus } from '@/lib/fire-lab-scene'
import type { LabPresetId, PaletteId } from '@/lib/lab-config'
import type { QualityId } from '@/lib/params'

export interface FireViewportProps {
  presetId: LabPresetId
  palette: PaletteId
  quality: QualityId
  preferWebGPU: boolean
  speed: number
  paused: boolean
  lit: boolean
  windStrength: number
  windDirection: number
  soundEnabled: boolean
  onStatus: (status: LabRuntimeStatus) => void
  onSoundUnlock: () => Promise<void>
}

/** 全屏 Three.js 画布容器 */
export function FireViewport({
  presetId,
  palette,
  quality,
  preferWebGPU,
  speed,
  paused,
  lit,
  windStrength,
  windDirection,
  soundEnabled,
  onStatus,
  onSoundUnlock,
}: FireViewportProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<FireLabScene | null>(null)
  const preferGpuRef = useRef(preferWebGPU)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const lab = new FireLabScene({
      container: host,
      presetId,
      palette,
      quality,
      preferWebGPU,
      onStatus,
    })
    sceneRef.current = lab
    const ro = new ResizeObserver(() => lab.resize())
    ro.observe(host)
    return () => {
      ro.disconnect()
      lab.dispose()
      sceneRef.current = null
    }
    // 仅挂载时创建 WebGL 上下文
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount-only
  }, [])

  useEffect(() => {
    void sceneRef.current?.setPreset(presetId)
  }, [presetId])

  useEffect(() => {
    void sceneRef.current?.setQuality(quality)
  }, [quality])

  useEffect(() => {
    if (preferWebGPU === preferGpuRef.current) return
    preferGpuRef.current = preferWebGPU
    void sceneRef.current?.setPreferWebGPU(preferWebGPU)
  }, [preferWebGPU])

  useEffect(() => {
    sceneRef.current?.setPalette(palette)
  }, [palette])

  useEffect(() => {
    sceneRef.current?.setSpeed(speed)
  }, [speed])

  useEffect(() => {
    sceneRef.current?.setPaused(paused)
  }, [paused])

  useEffect(() => {
    sceneRef.current?.setLit(lit)
  }, [lit])

  useEffect(() => {
    sceneRef.current?.setWind(windStrength, windDirection)
  }, [windStrength, windDirection])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    if (soundEnabled) {
      void (async () => {
        await onSoundUnlock()
        await scene.enableSound()
      })()
    } else {
      scene.disableSound()
    }
  }, [soundEnabled, onSoundUnlock])

  return (
    <div
      ref={hostRef}
      className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-border/60 bg-black"
      aria-label="火焰三维视口"
    />
  )
}