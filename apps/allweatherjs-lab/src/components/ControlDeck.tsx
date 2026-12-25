import type { ReactNode } from 'react'
import { CloudRain, Pause, Play, Volume2, VolumeX, Zap } from 'lucide-react'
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
import type { HudState } from '@/components/WeatherStage'

type StationApi = {
  setSeason: (s: string) => void
  setPreset: (p: string) => void
  setHour: (minutes: number) => void
  setControl: (id: string, value: number) => void
  toggleStormFront: () => boolean
  setPlaying: (v: boolean) => void
  setPlaybackRate: (r: number) => void
  setSoundEnabled: (v: boolean) => Promise<void>
}

const SEASONS = [
  { id: 'summer', label: '夏季' },
  { id: 'autumn', label: '秋季' },
  { id: 'winter', label: '冬季' },
  { id: 'spring', label: '春季' },
  { id: 'after', label: '雨后' },
] as const

const PRESETS = [
  { id: 'clear', label: '晴' },
  { id: 'fair', label: '少云' },
  { id: 'cloudy', label: '多云' },
  { id: 'fog', label: '雾' },
  { id: 'drizzle', label: '毛毛雨' },
  { id: 'rain', label: '雨' },
  { id: 'storm', label: '风暴' },
  { id: 'snow', label: '雪' },
] as const

function formatClock(hour: number) {
  const minute = Math.floor(hour * 60 + 0.00001) % 1440
  const h = Math.floor(minute / 60)
  const m = minute % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

type Props = {
  hud: HudState | null
  api: StationApi | null
}

export function ControlDeck({ hud, api }: Props) {
  if (!hud || !api) {
    return (
      <Card className="border-border/60 bg-card/85 shadow-lg backdrop-blur-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-medium">天气控制台</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">正在加载山谷与天空…</CardContent>
      </Card>
    )
  }

  const minute = Math.floor(hud.hour * 60 + 0.00001) % 1440
  const precipLabel = hud.frozen ? '降水（雪）' : '降水（雨）'

  const cycleRate = () => {
    const next = hud.rate === 1 ? 2 : hud.rate === 2 ? 4 : hud.rate === 4 ? 0.5 : 1
    api.setPlaybackRate(next)
  }

  return (
    <Card className="border-border/60 bg-card/90 max-h-[min(72vh,640px)] overflow-y-auto shadow-lg backdrop-blur-md">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <div>
          <CardTitle className="text-base font-medium">AllWeatherJS 天气站</CardTitle>
          <p className="text-muted-foreground mt-0.5 text-xs">拖动画面环顾 · 声音默认关闭</p>
        </div>
        <Badge variant="secondary" className="shrink-0 tabular-nums">
          风速 {hud.wind} m/s
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <FieldGroup>
          <Label>季节 / 场景</Label>
          <Select value={hud.season} onValueChange={(v) => v && api.setSeason(v)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SEASONS.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldGroup>

        <FieldGroup>
          <Label>天气预设</Label>
          <Select value={hud.preset} onValueChange={(v) => v && api.setPreset(v)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldGroup>

        <FieldGroup>
          <div className="flex items-center justify-between gap-2">
            <Label>一日时刻</Label>
            <span className="text-muted-foreground text-xs tabular-nums">{formatClock(hud.hour)}</span>
          </div>
          <Slider
            min={0}
            max={1440}
            step={5}
            value={[minute]}
            onValueChange={(v) => {
              const next = Array.isArray(v) ? v[0] : v
              if (typeof next === 'number') api.setHour(next)
            }}
            aria-label="太阳时刻"
          />
        </FieldGroup>

        <SliderRow label="云量" value={hud.clouds} max={100} onChange={(v) => api.setControl('clouds', v)} />
        <SliderRow
          label="风力"
          value={Math.round(hud.speed * 10) / 10}
          max={36}
          unit=" m/s"
          onChange={(v) => api.setControl('speed', v)}
        />
        <SliderRow label={precipLabel} value={hud.rain} max={100} onChange={(v) => api.setControl('rain', v)} />
        <SliderRow label="雾" value={hud.fog} max={100} onChange={(v) => api.setControl('fog', v)} />

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={hud.stormActive ? 'default' : 'secondary'}
            className="flex-1"
            onClick={() => api.toggleStormFront()}
          >
            <Zap className="size-4" />
            {hud.stormActive ? `停止锋面 (${hud.stormRemaining}s)` : '播放风暴锋面'}
          </Button>
          <Button type="button" variant="outline" size="icon" onClick={() => api.setPlaying(!hud.playing)}>
            {hud.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            <span className="sr-only">{hud.playing ? '暂停' : '播放'}</span>
          </Button>
          <Button type="button" variant="outline" onClick={cycleRate} className="tabular-nums">
            {hud.rate}×
          </Button>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2">
          <div className="flex items-center gap-2 text-sm">
            {hud.soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4 text-muted-foreground" />}
            空间天气音效
          </div>
          <Switch checked={hud.soundOn} onCheckedChange={(on) => void api.setSoundEnabled(on)} />
        </div>

        {hud.night && (
          <p className="text-muted-foreground flex items-center gap-2 text-xs">
            <CloudRain className="size-3.5" />
            夜间模式：天空已切换为夜空照明
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function FieldGroup({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2">{children}</div>
}

function SliderRow({
  label,
  value,
  max,
  unit = '%',
  onChange,
}: {
  label: string
  value: number
  max: number
  unit?: string
  onChange: (v: number) => void
}) {
  return (
    <FieldGroup>
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        <span className="text-muted-foreground text-xs tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <Slider
        min={0}
        max={max}
        step={label === '风力' ? 0.1 : 1}
        value={[value]}
        onValueChange={(v) => {
          const next = Array.isArray(v) ? v[0] : v
          if (typeof next === 'number') onChange(next)
        }}
      />
    </FieldGroup>
  )
}