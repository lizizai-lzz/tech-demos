import { Flame, Pause, Play, Volume2, VolumeX, Wind } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  LAB_PRESETS,
  PALETTE_CATALOG,
  type LabPresetId,
  type PaletteId,
} from '@/lib/lab-config'
import { QUALITY_OPTIONS, type QualityId } from '@/lib/params'
import type { LabRuntimeStatus, RenderBackend } from '@/lib/fire-lab-scene'

export interface ControlPanelProps {
  presetId: LabPresetId
  onPreset: (id: LabPresetId) => void
  palette: PaletteId
  onPalette: (id: PaletteId) => void
  quality: QualityId
  onQuality: (q: QualityId) => void
  lit: boolean
  onLit: (lit: boolean) => void
  speed: number
  onSpeed: (v: number) => void
  paused: boolean
  onPaused: (p: boolean) => void
  windStrength: number
  windDirection: number
  onWindStrength: (v: number) => void
  onWindDirection: (v: number) => void
  soundOn: boolean
  onSoundOn: (on: boolean) => void
  preferWebGPU: boolean
  onPreferWebGPU: (on: boolean) => void
  webGpuAvailable: boolean
}

export function ControlPanel(props: ControlPanelProps) {
  const {
    presetId,
    onPreset,
    palette,
    onPalette,
    quality,
    onQuality,
    lit,
    onLit,
    speed,
    onSpeed,
    paused,
    onPaused,
    windStrength,
    windDirection,
    onWindStrength,
    onWindDirection,
    soundOn,
    onSoundOn,
    preferWebGPU,
    onPreferWebGPU,
    webGpuAvailable,
  } = props

  return (
    <aside className="flex w-full max-w-md shrink-0 flex-col gap-3 overflow-y-auto p-3 lg:max-h-[calc(100vh-3.5rem)]">
      <Card className="border-border/70 bg-card/80 backdrop-blur-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Flame className="size-4 text-orange-400" />
            火源预设
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2">
          {LAB_PRESETS.map((p) => (
            <Button
              key={p.id}
              type="button"
              variant={presetId === p.id ? 'default' : 'outline'}
              size="sm"
              className="h-auto flex-col items-start gap-0.5 py-2"
              onClick={() => onPreset(p.id)}
            >
              <span>{p.label}</span>
              <span className="font-mono text-[10px] text-muted-foreground">{p.fireyId}</span>
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-card/80 backdrop-blur-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">焰色光谱（14）</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-1.5">
          {PALETTE_CATALOG.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onPalette(entry.id)}
              className={`rounded-lg border px-2 py-1.5 text-left text-xs transition-colors ${
                palette === entry.id
                  ? 'border-orange-500/60 bg-orange-500/10'
                  : 'border-border/60 bg-background/40 hover:bg-muted/50'
              }`}
            >
              <span>{entry.label}</span>
              <span className="block font-mono text-[10px] text-muted-foreground">{entry.id}</span>
            </button>
          ))}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-card/80 backdrop-blur-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">播放与物理</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={lit ? 'destructive' : 'default'}
              onClick={() => onLit(!lit)}
            >
              {lit ? '熄灭' : '点燃'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onPaused(!paused)}
            >
              {paused ? (
                <>
                  <Play className="size-3.5" /> 继续
                </>
              ) : (
                <>
                  <Pause className="size-3.5" /> 暂停
                </>
              )}
            </Button>
          </div>

          <div className="space-y-2">
            <Label>时间倍率 · {speed.toFixed(2)}×</Label>
            <Slider
              min={0.25}
              max={2}
              step={0.05}
              value={[speed]}
              onValueChange={(values) => {
                const v = Array.isArray(values) ? values[0] : values
                onSpeed(typeof v === 'number' ? v : 1)
              }}
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Wind className="size-3.5" /> 风力 · {(windStrength * 100).toFixed(0)}%
            </Label>
            <Slider
              min={0}
              max={1}
              step={0.02}
              value={[windStrength]}
              onValueChange={(values) => {
                const v = Array.isArray(values) ? values[0] : values
                onWindStrength(typeof v === 'number' ? v : 0)
              }}
            />
            <Label className="text-muted-foreground">风向 · {windDirection.toFixed(0)}°</Label>
            <Slider
              min={0}
              max={360}
              step={2}
              value={[windDirection]}
              onValueChange={(values) => {
                const v = Array.isArray(values) ? values[0] : values
                onWindDirection(typeof v === 'number' ? v : 0)
              }}
            />
          </div>

          <div className="space-y-2">
            <Label>画质档位</Label>
            <Select
              value={quality}
              onValueChange={(v) => v && onQuality(v as QualityId)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {QUALITY_OPTIONS.map((q) => (
                  <SelectItem key={q.id} value={q.id}>
                    {q.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <Label
              htmlFor="lab-fire-sound"
              className="flex cursor-pointer items-center gap-2"
            >
              {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
              环境火声
            </Label>
            <Switch
              id="lab-fire-sound"
              checked={soundOn}
              onCheckedChange={onSoundOn}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <Label>WebGPU 渲染</Label>
            <Switch
              checked={preferWebGPU}
              disabled={!webGpuAvailable}
              onCheckedChange={onPreferWebGPU}
            />
          </div>
        </CardContent>
      </Card>
    </aside>
  )
}

export function StatusBar({
  status,
  backend,
}: {
  status: LabRuntimeStatus
  backend: RenderBackend
}) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-background/90 px-4 py-2 text-xs text-muted-foreground backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">FPS {status.fps || '—'}</Badge>
        <Badge variant="outline">{backend}</Badge>
        <Badge variant="outline">{status.lit ? '燃烧中' : '余烬/熄灭'}</Badge>
        <span>辐射强度 {(status.radiance ?? 0).toFixed(2)}</span>
      </div>
      <span className="font-mono text-[10px]">FireyJS · MIT · vendor</span>
    </footer>
  )
}