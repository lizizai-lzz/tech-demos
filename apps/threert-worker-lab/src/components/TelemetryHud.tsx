import { Badge } from '@/components/ui/badge'
import type { TelemetrySample, ThreadMode } from '@/lib/telemetry'
import { SparklineChart } from './SparklineChart'

interface TelemetryHudProps {
  sample: TelemetrySample
  threadMode: ThreadMode
  frameHistory: Float32Array
  simHistory: Float32Array
  historyLength: number
  markers: { index: number; mode: ThreadMode }[]
  paused: boolean
}

export function TelemetryHud({
  sample,
  threadMode,
  frameHistory,
  simHistory,
  historyLength,
  markers,
  paused,
}: TelemetryHudProps) {
  return (
    <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[min(100%,320px)] flex-col gap-2 rounded-lg border border-white/10 bg-black/55 p-3 text-xs backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={threadMode === 'worker' ? 'default' : 'secondary'}>
          {threadMode === 'worker' ? 'Web Worker' : 'Main Thread'}
        </Badge>
        {paused ? <Badge variant="outline">已暂停</Badge> : null}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[11px] text-white/90">
        <span className="text-white/50">FPS</span>
        <span>{sample.fps.toFixed(1)}</span>
        <span className="text-white/50">帧耗时 ms</span>
        <span>{sample.frameMs.toFixed(2)}</span>
        <span className="text-white/50">模拟步 ms</span>
        <span>{sample.simMs.toFixed(2)}</span>
        <span className="text-white/50">卡顿帧 &gt;20ms</span>
        <span>{sample.dropped}</span>
      </div>
      <SparklineChart
        frame={frameHistory}
        sim={simHistory}
        length={historyLength}
        markers={markers}
      />
      <p className="text-[10px] leading-snug text-white/45">
        青色：帧耗时 · 橙色：模拟步 · 竖线：线程模式切换
      </p>
    </div>
  )
}