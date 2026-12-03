import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Download,
  ExternalLink,
  GitCompare,
  Layers,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { LayerPanel } from '@/components/LayerPanel'
import { CompositorView } from '@/components/CompositorView'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { MODE_LABELS, SAMPLES, assetUrl } from '@/data/samples'
import type { BboxPreset, LayerDef, WorkbenchMode } from '@/data/types'
import { exportLayersAsZip, fetchLayerBlob } from '@/lib/export-zip'

function initialVisibility(layers: LayerDef[]): Record<string, boolean> {
  return Object.fromEntries(layers.map((l) => [l.id, l.defaultVisible]))
}

export default function App() {
  const [mode, setMode] = useState<WorkbenchMode>('design')
  const sample = useMemo(
    () => SAMPLES.find((s) => s.mode === mode) ?? SAMPLES[0],
    [mode],
  )

  const [visibility, setVisibility] = useState<Record<string, boolean>>(() =>
    sample ? initialVisibility(sample.layers) : {},
  )
  const [selectedBbox, setSelectedBbox] = useState<BboxPreset | null>(null)
  const [compareMix, setCompareMix] = useState<number | null>(null)

  useEffect(() => {
    if (!sample) return
    setVisibility(initialVisibility(sample.layers))
    setSelectedBbox(null)
    setCompareMix(null)
  }, [sample])

  const orderedLayers = useMemo(() => {
    if (!sample) return []
    if (sample.mode !== 'bbox' || !selectedBbox) return sample.layers
    const hide = new Set(selectedBbox.hideLayerIds)
    const extract = sample.layers.find((l) => l.id === selectedBbox.extractLayerId)
    const base = sample.layers.filter(
      (l) =>
        !l.id.startsWith('extract-') &&
        !hide.has(l.id),
    )
    const extra = extract ? [extract] : []
    return [...base, ...extra]
  }, [sample, selectedBbox])

  const displayVisibility = useMemo(() => {
    if (!sample || sample.mode !== 'bbox' || !selectedBbox) return visibility
    const next = { ...visibility }
    for (const id of selectedBbox.hideLayerIds) next[id] = false
    next[selectedBbox.extractLayerId] = true
    for (const l of sample.layers) {
      if (l.id.startsWith('extract-') && l.id !== selectedBbox.extractLayerId) {
        next[l.id] = false
      }
    }
    return next
  }, [sample, selectedBbox, visibility])

  const allOn = sample?.layers.every(
    (l) =>
      !l.id.startsWith('extract-') &&
      (displayVisibility[l.id] ?? l.defaultVisible),
  )

  const onToggle = useCallback((id: string, visible: boolean) => {
    setVisibility((prev) => ({ ...prev, [id]: visible }))
  }, [])

  const applyBbox = (bbox: BboxPreset) => {
    setSelectedBbox(bbox)
    toast.success(`已加载预计算提取层：${bbox.label}`)
  }

  const handleExport = async () => {
    if (!sample) return
    const visibleLayers = orderedLayers.filter(
      (l) => displayVisibility[l.id] !== false,
    )
    if (visibleLayers.length === 0) {
      toast.error('没有可见图层可导出')
      return
    }
    try {
      const entries = await Promise.all(
        visibleLayers.map(async (l) => ({
          name: `${l.id}-${l.name}.png`,
          blob: await fetchLayerBlob(assetUrl(sample.id, l.file)),
        })),
      )
      const zip = await exportLayersAsZip(entries)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(zip)
      a.download = `${sample.id}-visible-layers.zip`
      a.click()
      URL.revokeObjectURL(a.href)
      toast.success(`已导出 ${entries.length} 个 RGBA PNG`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '导出失败')
    }
  }

  if (!sample) {
    return (
      <p className="p-8 text-muted-foreground">
        未找到样张，请先运行 <code>bun run generate:samples</code>
      </p>
    )
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border/70 bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight">
                Ming-Image 图层工作台
              </h1>
              <Badge variant="destructive" className="font-normal">
                空跑 / 预计算拆层，未加载 6B 权重
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              演示 Design Layer 三种路径的可编辑 RGBA 图层流程（本地合成，无在线推理）。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2.5 text-xs hover:bg-muted"
              href="https://huggingface.co/inclusionAI/Ming-Image-0.2-Design-Layer"
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink className="size-3.5" />
              上游模型 MIT
            </a>
            <a
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2.5 text-xs hover:bg-muted"
              href="https://github.com/inclusionAI/Ming-Image"
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink className="size-3.5" />
              Ming-Image
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                拆解路径
              </CardTitle>
              <CardDescription>{sample.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(Object.keys(MODE_LABELS) as WorkbenchMode[]).map((m) => (
                <Button
                  key={m}
                  variant={mode === m ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMode(m)}
                >
                  {MODE_LABELS[m]}
                </Button>
              ))}
            </CardContent>
          </Card>

          {sample.mode === 'bbox' && sample.bboxes && (
            <Card>
              <CardHeader>
                <CardTitle>框选提取（0–999 xyxy）</CardTitle>
                <CardDescription>
                  点选预置归一化框，展示协议与预计算提取层（非现场推理）。
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {sample.bboxes.map((b) => (
                  <Button
                    key={b.id}
                    variant={selectedBbox?.id === b.id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => applyBbox(b)}
                  >
                    {b.label}
                  </Button>
                ))}
              </CardContent>
            </Card>
          )}

          <CompositorView
            sample={sample}
            orderedLayers={orderedLayers}
            visibility={displayVisibility}
            selectedBbox={selectedBbox}
            compareMix={compareMix}
            showBboxOverlay={sample.mode === 'bbox'}
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitCompare className="size-4" />
                叠回对照
              </CardTitle>
              <CardDescription>
                全部图层可见时，拖动滑杆对比原图与合成结果。
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <input
                type="range"
                min={0}
                max={100}
                disabled={!allOn}
                value={compareMix !== null ? compareMix * 100 : 50}
                onChange={(e) => setCompareMix(Number(e.target.value) / 100)}
                className="w-full disabled:opacity-40"
              />
              <p className="text-xs text-muted-foreground">
                {allOn
                  ? compareMix === null
                    ? '拖动滑杆开启对比'
                    : `原图 ← ${Math.round((compareMix ?? 0) * 100)}% → 合成`
                  : '请先打开全部非提取图层以启用对照'}
              </p>
              {allOn && compareMix === null && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-fit"
                  onClick={() => setCompareMix(0.5)}
                >
                  开启对照
                </Button>
              )}
            </CardContent>
          </Card>
        </section>

        <aside className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="size-4" />
                {sample.title}
              </CardTitle>
              <CardDescription>
                {sample.width}×{sample.height}px · 后→前叠绘
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LayerPanel
                sampleId={sample.id}
                layers={
                  sample.mode === 'bbox'
                    ? sample.layers.filter((l) => !l.id.startsWith('extract-'))
                    : sample.layers
                }
                visibility={
                  sample.mode === 'bbox'
                    ? Object.fromEntries(
                        sample.layers
                          .filter((l) => !l.id.startsWith('extract-'))
                          .map((l) => [l.id, displayVisibility[l.id] ?? true]),
                      )
                    : displayVisibility
                }
                onToggle={onToggle}
              />
            </CardContent>
          </Card>

          <Button onClick={() => void handleExport()} className="w-full">
            <Download className="size-4" />
            导出可见图层 ZIP
          </Button>
        </aside>
      </main>
    </div>
  )
}