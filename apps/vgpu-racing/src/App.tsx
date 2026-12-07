import { useCallback, useState } from 'react'
import type { RaceSnapshot } from './physics/types'
import { nearestOnCenterline, createDefaultTrack } from './physics/track'
import { RaceCanvas } from './components/RaceCanvas'
import { Hud } from './components/Hud'
import { Badge } from '@/components/ui/badge'

const TRACK = createDefaultTrack()

function gapAlongTrack(player: RaceSnapshot['cars'][0], rival: RaceSnapshot['cars'][0]) {
  const p = nearestOnCenterline({ x: player.x, y: player.y }, TRACK)
  const r = nearestOnCenterline({ x: rival.x, y: rival.y }, TRACK)
  const lapDiff = rival.lap - player.lap
  let prog = r.progress - p.progress + lapDiff
  if (prog > 0.5) prog -= 1
  if (prog < -0.5) prog += 1
  const trackLen = 2 * Math.PI * 220
  return prog * trackLen
}

export default function App() {
  const [snapshot, setSnapshot] = useState<RaceSnapshot | null>(null)
  const [rendererLabel, setRendererLabel] = useState('')

  const onTelemetry = useCallback((snap: RaceSnapshot, label: string) => {
    setSnapshot(snap)
    setRendererLabel(label)
  }, [])

  const player = snapshot?.cars[0]
  const rival = snapshot?.cars[1]
  const gap =
    player && rival ? gapAlongTrack(player, rival) : null

  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-4 p-4 md:p-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight">vgpu 赛车 Playground</h1>
          <Badge variant="outline">自研演示 · 非官方 Vercel Racing</Badge>
        </div>
        <p className="max-w-3xl text-sm text-muted-foreground leading-relaxed">
          灵感来自{' '}
          <a
            className="underline underline-offset-2"
            href="https://x.com/vercel/status/2128920994689454100"
            target="_blank"
            rel="noreferrer"
          >
            Vercel 公开帖
          </a>
          {' '}与开源库{' '}
          <a
            className="underline underline-offset-2"
            href="https://github.com/vercel-labs/vgpu"
            target="_blank"
            rel="noreferrer"
          >
            vgpu
          </a>
          ：物理在 Worker 中以 1/60s 固定步进，画面默认经 WebGPU 绘制。本页赛道与 AI 均为仓库内置，未使用官方 bot.wasm 或素材。
        </p>
      </header>

      <p className="text-xs text-muted-foreground">
        物理线程：Worker · 目标帧率 60 FPS · 玩家对战 2 名内置启发式 AI
      </p>

      <div className="grid flex-1 gap-4 md:grid-cols-[1fr_240px]">
        <RaceCanvas onTelemetry={onTelemetry} />
        <Hud snapshot={snapshot} rendererLabel={rendererLabel} gapMeters={gap} />
      </div>
    </div>
  )
}