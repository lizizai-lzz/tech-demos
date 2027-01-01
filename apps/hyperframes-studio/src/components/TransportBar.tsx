import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Maximize2,
  Monitor,
  Pause,
  Play,
  Smartphone,
} from "lucide-react"
import type { StageAspect } from "@/components/HyperframesStage"

const SPEEDS = [0.5, 1, 1.5, 2] as const

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00"
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, "0")}`
}

type TransportBarProps = {
  paused: boolean
  currentTime: number
  duration: number
  playbackRate: number
  loop: boolean
  aspect: StageAspect
  scrubbing: boolean
  onPlayPause: () => void
  onSeekFraction: (fraction: number) => void
  onScrubStart: () => void
  onScrubEnd: () => void
  onSpeedChange: (rate: number) => void
  onLoopChange: (loop: boolean) => void
  onAspectChange: (aspect: StageAspect) => void
  onFullscreen: () => void
}

export function TransportBar({
  paused,
  currentTime,
  duration,
  playbackRate,
  loop,
  aspect,
  scrubbing,
  onPlayPause,
  onSeekFraction,
  onScrubStart,
  onScrubEnd,
  onSpeedChange,
  onLoopChange,
  onAspectChange,
  onFullscreen,
}: TransportBarProps) {
  const fraction =
    duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0

  return (
    <div className="bg-card/80 space-y-3 rounded-lg border p-3 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="icon-sm"
          variant="secondary"
          onClick={onPlayPause}
          aria-label={paused ? "播放" : "暂停"}
        >
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </Button>
        <div className="text-muted-foreground min-w-[96px] text-xs tabular-nums">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>
        <div className="flex flex-1 items-center gap-2">
          <Slider
            min={0}
            max={1000}
            step={1}
            value={[Math.round(fraction * 1000)]}
            onValueChange={(v) => onSeekFraction((v[0] ?? 0) / 1000)}
            onPointerDown={onScrubStart}
            onPointerUp={onScrubEnd}
            onLostPointerCapture={onScrubEnd}
            aria-label="播放进度"
          />
        </div>
        <Select
          value={String(playbackRate)}
          onValueChange={(v) => onSpeedChange(Number(v))}
        >
          <SelectTrigger className="w-[92px]" size="sm">
            <SelectValue placeholder="倍速" />
          </SelectTrigger>
          <SelectContent>
            {SPEEDS.map((speed) => (
              <SelectItem key={speed} value={String(speed)}>
                {speed}x
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="loop-switch"
            checked={loop}
            onCheckedChange={onLoopChange}
          />
          <Label htmlFor="loop-switch" className="text-xs">
            循环播放
          </Label>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant={aspect === "16:9" ? "default" : "outline"}
            onClick={() => onAspectChange("16:9")}
          >
            <Monitor className="size-3.5" />
            16:9
          </Button>
          <Button
            type="button"
            size="sm"
            variant={aspect === "9:16" ? "default" : "outline"}
            onClick={() => onAspectChange("9:16")}
          >
            <Smartphone className="size-3.5" />
            9:16
          </Button>
        </div>
        <Button type="button" size="sm" variant="ghost" onClick={onFullscreen}>
          <Maximize2 className="size-3.5" />
          全屏
        </Button>
        {scrubbing ? (
          <span className="text-muted-foreground text-xs">拖拽预览中…</span>
        ) : null}
      </div>
    </div>
  )
}