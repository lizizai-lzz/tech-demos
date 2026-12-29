import { useCallback, useMemo, useState } from 'react'
import { ControlPanel, StatusBar } from '@/components/ControlPanel'
import { FireViewport } from '@/components/FireViewport'
import { getPresetMeta, type LabPresetId, type PaletteId } from '@/lib/lab-config'
import type { LabRuntimeStatus } from '@/lib/fire-lab-scene'
import { clampPlaybackSpeed, type QualityId } from '@/lib/params'

const defaultStatus: LabRuntimeStatus = {
  fps: 0,
  backend: 'WebGL2',
  lit: true,
  radiance: 0,
}

export default function App() {
  const [presetId, setPresetId] = useState<LabPresetId>('campfire')
  const [palette, setPalette] = useState<PaletteId>('flame')
  const [quality, setQuality] = useState<QualityId>('balanced')
  const [lit, setLit] = useState(true)
  const [paused, setPaused] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [windStrength, setWindStrength] = useState(0.18)
  const [windDirection, setWindDirection] = useState(42)
  const [soundOn, setSoundOn] = useState(false)
  const [preferWebGPU, setPreferWebGPU] = useState(false)
  const [status, setStatus] = useState<LabRuntimeStatus>(defaultStatus)

  const webGpuAvailable = useMemo(
    () => typeof navigator !== 'undefined' && 'gpu' in navigator,
    [],
  )

  const handlePreset = useCallback((id: LabPresetId) => {
    setPresetId(id)
    const meta = getPresetMeta(id)
    setPalette(meta.defaultPalette)
  }, [])

  const onSoundUnlock = useCallback(async () => {
    /* 由 FireLabScene 在用户点击开关时解锁 AudioContext */
  }, [])

  return (
    <div className="dark flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">FireyJS 焰色实验室</h1>
          <p className="text-xs text-muted-foreground">
            实时三维火焰 · 十四种焰色光谱 · 零 API 依赖
          </p>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:h-[calc(100vh-7rem)] lg:flex-row">
        <FireViewport
          presetId={presetId}
          palette={palette}
          quality={quality}
          preferWebGPU={preferWebGPU}
          speed={clampPlaybackSpeed(speed)}
          paused={paused}
          lit={lit}
          windStrength={windStrength}
          windDirection={windDirection}
          soundEnabled={soundOn}
          onStatus={setStatus}
          onSoundUnlock={onSoundUnlock}
        />
        <ControlPanel
          presetId={presetId}
          onPreset={handlePreset}
          palette={palette}
          onPalette={setPalette}
          quality={quality}
          onQuality={setQuality}
          lit={lit}
          onLit={setLit}
          speed={speed}
          onSpeed={setSpeed}
          paused={paused}
          onPaused={setPaused}
          windStrength={windStrength}
          windDirection={windDirection}
          onWindStrength={setWindStrength}
          onWindDirection={setWindDirection}
          soundOn={soundOn}
          onSoundOn={setSoundOn}
          preferWebGPU={preferWebGPU}
          onPreferWebGPU={setPreferWebGPU}
          webGpuAvailable={webGpuAvailable}
        />
      </div>

      <StatusBar status={status} backend={status.backend} />
    </div>
  )
}