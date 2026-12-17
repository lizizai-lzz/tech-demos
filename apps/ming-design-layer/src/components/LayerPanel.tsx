import { Eye, EyeOff } from 'lucide-react'
import { assetUrl } from '@/data/samples'
import type { LayerDef } from '@/data/types'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

type Props = {
  sampleId: string
  layers: LayerDef[]
  visibility: Record<string, boolean>
  onToggle: (id: string, visible: boolean) => void
}

export function LayerPanel({ sampleId, layers, visibility, onToggle }: Props) {
  const frontToBack = [...layers].reverse()

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>图层树（前 → 后）</span>
        <span>{layers.length} 层</span>
      </div>
      <ul className="flex max-h-[min(60vh,520px)] flex-col gap-1.5 overflow-y-auto pr-1">
        {frontToBack.map((layer, index) => {
          const visible = visibility[layer.id] ?? true
          return (
            <li
              key={layer.id}
              className={cn(
                'flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-2 py-1.5',
                !visible && 'opacity-60',
              )}
            >
              <Badge variant="outline" className="shrink-0 tabular-nums">
                {index + 1}
              </Badge>
              <img
                src={assetUrl(sampleId, layer.file)}
                alt=""
                className="size-10 shrink-0 rounded border border-border/50 bg-[repeating-conic-gradient(#e5e5e5_0%_25%,#fff_0%_50%)] bg-[length:8px_8px] object-contain"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{layer.name}</p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  {visible ? (
                    <>
                      <Eye className="size-3" /> 可见
                    </>
                  ) : (
                    <>
                      <EyeOff className="size-3" /> 隐藏
                    </>
                  )}
                </p>
              </div>
              <Switch
                checked={visible}
                onCheckedChange={(v) => onToggle(layer.id, Boolean(v))}
                aria-label={`切换 ${layer.name}`}
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}