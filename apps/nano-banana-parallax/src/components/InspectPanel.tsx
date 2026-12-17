import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import type { LayerId, SpeedMultipliers } from "@/lib/parallax"
import { ChevronDown, ChevronUp, Layers } from "lucide-react"
import { useState } from "react"

export interface InspectPanelProps {
  open: boolean
  onToggle: () => void
  p: number
  sceneName: string
  speeds: SpeedMultipliers
  onSpeedsChange: (next: SpeedMultipliers) => void
  layerVisible: Record<LayerId, boolean>
  onLayerVisibleChange: (layer: LayerId, value: boolean) => void
  explode: boolean
  onExplodeChange: (value: boolean) => void
}

const LAYER_LABELS: { id: LayerId; label: string }[] = [
  { id: "scene", label: "z-scene（远景）" },
  { id: "mid", label: "z-mid（中景）" },
  { id: "near", label: "z-near（近景）" },
]

export function InspectPanel({
  open,
  onToggle,
  p,
  sceneName,
  speeds,
  onSpeedsChange,
  layerVisible,
  onLayerVisibleChange,
  explode,
  onExplodeChange,
}: InspectPanelProps) {
  const [collapsed, setCollapsed] = useState(false)

  if (!open) {
    return (
      <button
        type="button"
        className="inspect-fab"
        onClick={onToggle}
        aria-label="打开拆层检视台"
      >
        <Layers className="size-4" />
      </button>
    )
  }

  return (
    <Card className="inspect-panel fixed right-4 bottom-4 z-50 w-[min(100vw-2rem,22rem)] shadow-lg">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Layers className="size-4" />
          拆层检视台
        </CardTitle>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={collapsed ? "展开" : "收起"}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onToggle}>
            关闭
          </Button>
        </div>
      </CardHeader>
      {!collapsed && (
        <CardContent className="flex flex-col gap-3">
          <dl className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
            <dt className="text-muted-foreground">滚动进度 p</dt>
            <dd className="font-mono">{p.toFixed(3)}</dd>
            <dt className="text-muted-foreground">当前幕</dt>
            <dd>{sceneName}</dd>
          </dl>

          {LAYER_LABELS.map(({ id, label }) => (
            <div key={id} className="flex items-center justify-between gap-2">
              <Label htmlFor={`layer-${id}`}>{label}</Label>
              <Switch
                id={`layer-${id}`}
                checked={layerVisible[id]}
                onCheckedChange={(v) => onLayerVisibleChange(id, v)}
              />
            </div>
          ))}

          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="explode">拆开图层（爆炸视图）</Label>
            <Switch id="explode" checked={explode} onCheckedChange={onExplodeChange} />
          </div>

          {LAYER_LABELS.map(({ id, label }) => (
            <div key={`speed-${id}`} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>{label} 速度</span>
                <span className="font-mono">{speeds[id].toFixed(2)}×</span>
              </div>
              <Slider
                min={0.5}
                max={4}
                step={0.05}
                value={[speeds[id]]}
                onValueChange={(v) => {
                  const next = Array.isArray(v) ? v[0] : speeds[id]
                  onSpeedsChange({ ...speeds, [id]: next ?? speeds[id] })
                }}
              />
            </div>
          ))}
        </CardContent>
      )}
    </Card>
  )
}