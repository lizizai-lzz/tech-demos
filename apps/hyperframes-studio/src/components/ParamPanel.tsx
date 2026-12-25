import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import type { ColorGradingState } from "@/components/HyperframesStage"
import type { TemplateParams } from "@/lib/template-types"

type ParamPanelProps = {
  params: TemplateParams
  colorGrading: ColorGradingState
  onParamsChange: (patch: Partial<TemplateParams>) => void
  onColorGradingChange: (patch: Partial<ColorGradingState>) => void
  onResetTemplate: () => void
}

export function ParamPanel({
  params,
  colorGrading,
  onParamsChange,
  onColorGradingChange,
  onResetTemplate,
}: ParamPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">快捷调参</h3>
        <Button type="button" size="sm" variant="outline" onClick={onResetTemplate}>
          重置模板
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="title">主标题</Label>
        <Input
          id="title"
          value={params.title}
          onChange={(e) => onParamsChange({ title: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="subtitle">副标题</Label>
        <Input
          id="subtitle"
          value={params.subtitle}
          onChange={(e) => onParamsChange({ subtitle: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="primary">主题色</Label>
          <div className="flex gap-2">
            <Input
              id="primary"
              type="color"
              className="h-9 w-12 shrink-0 p-1"
              value={params.primaryColor}
              onChange={(e) =>
                onParamsChange({ primaryColor: e.target.value })
              }
            />
            <Input
              value={params.primaryColor}
              onChange={(e) =>
                onParamsChange({ primaryColor: e.target.value })
              }
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="accent">强调色</Label>
          <div className="flex gap-2">
            <Input
              id="accent"
              type="color"
              className="h-9 w-12 shrink-0 p-1"
              value={params.accentColor}
              onChange={(e) => onParamsChange({ accentColor: e.target.value })}
            />
            <Input
              value={params.accentColor}
              onChange={(e) => onParamsChange({ accentColor: e.target.value })}
            />
          </div>
        </div>
      </div>
      <PaceControl params={params} onParamsChange={onParamsChange} />
      <ColorGradingControls
        colorGrading={colorGrading}
        onColorGradingChange={onColorGradingChange}
      />
    </div>
  )
}

function PaceControl({
  params,
  onParamsChange,
}: {
  params: TemplateParams
  onParamsChange: (patch: Partial<TemplateParams>) => void
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>动画节奏</Label>
        <span className="text-muted-foreground text-xs tabular-nums">
          {params.pace.toFixed(2)}x
        </span>
      </div>
      <Slider
        min={75}
        max={150}
        step={1}
        value={[Math.round(params.pace * 100)]}
        onValueChange={(v) =>
          onParamsChange({ pace: (v[0] ?? 100) / 100 })
        }
      />
    </div>
  )
}

function ColorGradingControls({
  colorGrading,
  onColorGradingChange,
}: {
  colorGrading: ColorGradingState
  onColorGradingChange: (patch: Partial<ColorGradingState>) => void
}) {
  const rows: {
    key: keyof ColorGradingState
    label: string
    min: number
    max: number
    scale: number
  }[] = [
    { key: "brightness", label: "亮度", min: -30, max: 30, scale: 100 },
    { key: "contrast", label: "对比度", min: -30, max: 30, scale: 100 },
    { key: "saturation", label: "饱和度", min: -50, max: 50, scale: 100 },
  ]

  return (
    <div className="space-y-3 border-t pt-3">
      <h4 className="text-xs font-semibold tracking-wide">舞台调色</h4>
      {rows.map((row) => (
        <div key={row.key} className="space-y-1">
          <div className="flex justify-between text-xs">
            <Label>{row.label}</Label>
            <span className="text-muted-foreground tabular-nums">
              {colorGrading[row.key].toFixed(2)}
            </span>
          </div>
          <Slider
            min={row.min}
            max={row.max}
            step={1}
            value={[Math.round(colorGrading[row.key] * row.scale)]}
            onValueChange={(v) =>
              onColorGradingChange({
                [row.key]: (v[0] ?? 0) / row.scale,
              })
            }
          />
        </div>
      ))}
    </div>
  )
}