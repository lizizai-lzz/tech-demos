import { useCallback, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { SimViewport } from '@/components/SimViewport'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  CLOTH_PRESET_LABELS,
  SOFT_PRESET_LABELS,
  type ClothPresetId,
  type PlaygroundTelemetry,
  type SceneKind,
  type SoftPresetId,
} from '@/sim/types'

const SCENE_OPTIONS: { value: SceneKind; label: string }[] = [
  { value: 'cloth', label: '布料披球' },
  { value: 'soft', label: '软体果冻' },
]

export default function App() {
  const [scene, setScene] = useState<SceneKind>('cloth')
  const [clothPreset, setClothPreset] = useState<ClothPresetId>('cotton')
  const [softPreset, setSoftPreset] = useState<SoftPresetId>('jelly')
  const [resetToken, setResetToken] = useState(0)
  const [telemetry, setTelemetry] = useState<PlaygroundTelemetry>({
    fps: 0,
    vertexCount: 0,
    backendLabel: '检测中…',
    cpuFallback: false,
  })

  const onTelemetry = useCallback((t: PlaygroundTelemetry) => {
    setTelemetry(t)
  }, [])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="border-b border-border/80 bg-card/60 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-lg font-semibold tracking-tight">NeDO 形变物理实验台</h1>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
              灵感来自{' '}
              <a
                className="text-primary underline-offset-2 hover:underline"
                href="https://x.com/scottstts/status/2130085353239261390"
                target="_blank"
                rel="noreferrer"
              >
                NeDO Web Sim
              </a>
              （神经可变形优化器，WebGPU 计算着色器）。本页为自研 playground，非上游官方展示复刻。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={telemetry.cpuFallback ? 'destructive' : 'secondary'}>
              {telemetry.backendLabel}
            </Badge>
            <Badge variant="outline">{telemetry.fps} FPS</Badge>
            <Badge variant="outline">{telemetry.vertexCount} 顶点</Badge>
          </div>
        </div>
      </header>

      <div className="relative mx-auto w-full max-w-6xl flex-1 min-h-[min(70vh,720px)]">
        <SimViewport
          scene={scene}
          clothPreset={clothPreset}
          softPreset={softPreset}
          resetToken={resetToken}
          onTelemetry={onTelemetry}
        />

        <aside className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center sm:inset-x-auto sm:right-3 sm:justify-end">
          <div className="pointer-events-auto w-full max-w-sm space-y-3 rounded-xl border border-border/80 bg-card/90 p-4 shadow-lg backdrop-blur-md">
            <div className="space-y-2">
              <Label>场景</Label>
              <Select value={scene} onValueChange={(v) => v && setScene(v as SceneKind)}>
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {SCENE_OPTIONS.find((o) => o.value === scene)?.label ?? '场景'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SCENE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {scene === 'cloth' ? (
              <div className="space-y-2">
                <Label>布料材质</Label>
                <Select
                  value={clothPreset}
                  onValueChange={(v) => v && setClothPreset(v as ClothPresetId)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {CLOTH_PRESET_LABELS[clothPreset]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.entries(CLOTH_PRESET_LABELS) as [ClothPresetId, string][]).map(
                      ([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>软体材质</Label>
                <Select
                  value={softPreset}
                  onValueChange={(v) => v && setSoftPreset(v as SoftPresetId)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {SOFT_PRESET_LABELS[softPreset]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.entries(SOFT_PRESET_LABELS) as [SoftPresetId, string][]).map(
                      ([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => setResetToken((n) => n + 1)}
            >
              <RotateCcw data-icon="inline-start" />
              重置模拟
            </Button>

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              鼠标左键在布料或果冻上按下并拖动可抓取形变；右键旋转视角。无 WebGPU 时将自动切换 CPU
              参考后端与小网格。
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}