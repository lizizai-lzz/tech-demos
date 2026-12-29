import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import {
  CHART_PRESETS,
  presetParamValues,
  type ChartParam,
  type ChartPresetId,
} from '@/lib/chart-presets'
import { renderChartTimed } from '@/lib/chart-render'
import { getOfficeCharts } from '@/lib/wasm'
import { downloadBlob } from '@/lib/utils'

export function ChartsLab() {
  const [presetId, setPresetId] = useState<ChartPresetId>('bar2d')
  const [params, setParams] = useState<Record<string, number>>(() =>
    presetParamValues(CHART_PRESETS[0]!),
  )
  const [xmlOverride, setXmlOverride] = useState('')
  const [useCustomXml, setUseCustomXml] = useState(false)
  const [svg, setSvg] = useState<string | null>(null)
  const [renderMs, setRenderMs] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const preset = useMemo(
    () => CHART_PRESETS.find((p) => p.id === presetId) ?? CHART_PRESETS[0]!,
    [presetId],
  )

  const xml = useMemo(() => {
    if (useCustomXml && xmlOverride.trim()) return xmlOverride
    return preset.buildXml(params)
  }, [preset, params, useCustomXml, xmlOverride])

  useEffect(() => {
    setParams(presetParamValues(preset))
    setUseCustomXml(false)
    setXmlOverride(preset.buildXml(presetParamValues(preset)))
  }, [preset])

  useEffect(() => {
    if (!useCustomXml) {
      setXmlOverride(preset.buildXml(params))
    }
  }, [params, preset, useCustomXml])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    getOfficeCharts()
      .then((renderer) => {
        const { svg: next, renderMs: ms } = renderChartTimed(renderer, xml)
        if (!cancelled) {
          setSvg(next)
          setRenderMs(ms)
          if (!next) setError('renderChart 返回空（可能为不支持的图表类型）')
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : '渲染失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [xml])

  const selectPreset = (id: ChartPresetId) => {
    setPresetId(id)
  }

  const downloadSvg = () => {
    if (!svg) return
    downloadBlob(svg, `office-chart-${presetId}.svg`, 'image/svg+xml')
    toast.success('已下载 SVG')
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Office 图表 SVG 实验室</CardTitle>
            <CardDescription>
              4 种典型 Office Open XML 预设 · 调参或编辑 XML 实时渲染
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {renderMs != null && (
              <Badge variant="secondary">渲染 {renderMs.toFixed(2)} ms</Badge>
            )}
            <Button type="button" size="sm" onClick={downloadSvg} disabled={!svg}>
              <Download className="size-4" />
              下载 SVG
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {CHART_PRESETS.map((p) => (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant={presetId === p.id ? 'default' : 'outline'}
                onClick={() => selectPreset(p.id)}
              >
                {p.title}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">数值参数</CardTitle>
          <CardDescription>{preset.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {preset.params.map((param) => (
            <ParamSlider
              key={param.id}
              param={param}
              value={params[param.id] ?? param.value}
              onChange={(v) => setParams((prev) => ({ ...prev, [param.id]: v }))}
              disabled={useCustomXml}
            />
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={useCustomXml}
              onChange={(e) => setUseCustomXml(e.target.checked)}
            />
            使用下方自定义 XML（忽略滑块生成的模板）
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Chart XML</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            className="min-h-64 font-mono text-xs"
            value={xmlOverride}
            onChange={(e) => {
              setXmlOverride(e.target.value)
              setUseCustomXml(true)
            }}
          />
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">SVG 预览</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <p className="text-sm text-muted-foreground">初始化 WASM…</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <ScrollArea className="max-h-[480px] rounded-lg border bg-muted/20 p-4">
            {svg ? (
              <div
                className="mx-auto max-w-full [&_svg]:h-auto [&_svg]:max-w-full"
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            ) : (
              !loading && <p className="text-sm text-muted-foreground">无可渲染 SVG</p>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}

function ParamSlider({
  param,
  value,
  onChange,
  disabled,
}: {
  param: ChartParam
  value: number
  onChange: (v: number) => void
  disabled?: boolean
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <Label>{param.label}</Label>
        <span className="tabular-nums text-muted-foreground">{value}</span>
      </div>
      <Slider
        min={param.min}
        max={param.max}
        step={param.step}
        value={[value]}
        disabled={disabled}
        onValueChange={(v) => {
          const arr = Array.isArray(v) ? v : [v]
          onChange(arr[0] ?? param.value)
        }}
      />
    </div>
  )
}