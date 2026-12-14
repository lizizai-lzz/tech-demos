import { useCallback, useEffect, useMemo, useState } from 'react'
import { CharacterStage } from '@/components/CharacterStage'
import { LayerThumb } from '@/components/LayerThumb'
import { NinePoseGrid } from '@/components/NinePoseGrid'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { useLive2DPreview } from '@/hooks/useLive2DPreview'
import {
  computeAlignmentOffsets,
  compositeSilhouetteIoU,
} from '@/lib/alignment'
import { CHARACTER_LAYERS, footprintsForAlignment, type LayerId } from '@/lib/character/layers'
import {
  DEFAULT_PARAMS,
  PARAM_META,
  PIPELINE_STEPS,
  type Live2DParams,
  type ParamKey,
} from '@/lib/params'
import { Play, Pause, Sparkles } from 'lucide-react'

function initialVisibility(): Record<LayerId, boolean> {
  const v = {} as Record<LayerId, boolean>
  for (const l of CHARACTER_LAYERS) v[l.id] = true
  return v
}

function initialOpacity(): Record<LayerId, number> {
  const o = {} as Record<LayerId, number>
  for (const l of CHARACTER_LAYERS) o[l.id] = 1
  return o
}

export default function App() {
  const [step, setStep] = useState(0)
  const [autoPlay, setAutoPlay] = useState(false)
  const [aligned, setAligned] = useState(false)
  const [overlapOn, setOverlapOn] = useState(false)
  const [inpaintBefore, setInpaintBefore] = useState(true)
  const [idleAnim, setIdleAnim] = useState(true)
  const [nineOpen, setNineOpen] = useState(false)
  const [params, setParams] = useState<Live2DParams>(DEFAULT_PARAMS)
  const [held, setHeld] = useState<Partial<Record<ParamKey, boolean>>>({})
  const [visibility, setVisibility] = useState(initialVisibility)
  const [opacity, setOpacity] = useState(initialOpacity)
  const [hoverLayer, setHoverLayer] = useState<LayerId | null>(null)

  const footprints = useMemo(() => footprintsForAlignment(), [])
  const iouBefore = useMemo(
    () => compositeSilhouetteIoU(footprints),
    [footprints],
  )
  const iouAfter = useMemo(() => {
    const fix = computeAlignmentOffsets(footprints)
    return compositeSilhouetteIoU(footprints, fix)
  }, [footprints])

  useEffect(() => {
    if (!autoPlay) return
    const id = window.setInterval(() => {
      setStep((s) => (s >= 4 ? 0 : s + 1))
    }, 3200)
    return () => clearInterval(id)
  }, [autoPlay])

  const previewFrame = useLive2DPreview(params, idleAnim && step === 4, held)

  const releaseAll = useCallback(() => setHeld({}), [])

  const setParam = (key: ParamKey, value: number) => {
    setParams((p) => ({ ...p, [key]: value }))
  }

  const staticOptions = useMemo(
    () => ({
      params: DEFAULT_PARAMS,
      physics: previewFrame.physics,
      aligned: step >= 2 ? aligned : false,
      visibility,
      opacity,
      highlightLayer: hoverLayer,
      faceInpaintIncomplete:
        step === 2 && inpaintBefore && !visibility.hairFront,
      overlapHighlight: step === 2 && overlapOn,
    }),
    [
      previewFrame.physics,
      aligned,
      visibility,
      opacity,
      hoverLayer,
      step,
      inpaintBefore,
      overlapOn,
    ],
  )

  const previewOptions = useMemo(
    () => ({
      params: previewFrame.params,
      physics: previewFrame.physics,
      aligned: true,
      visibility,
      opacity,
      highlightLayer: hoverLayer,
    }),
    [previewFrame, visibility, opacity, hoverLayer],
  )

  const sortedLayers = useMemo(
    () => [...CHARACTER_LAYERS].sort((a, b) => b.z - a.z),
    [],
  )

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/80 px-4 py-4 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold">立绘 → Live2D 分层绑定向导台</h1>
            <Badge variant="secondary">浏览器演示</Badge>
          </div>
          <p className="text-muted-foreground max-w-3xl text-sm leading-relaxed">
            灵感来自{' '}
            <a
              className="text-primary underline"
              href="https://github.com/shino369/live2d-from-image"
              target="_blank"
              rel="noreferrer"
            >
              shino369/live2d-from-image
            </a>{' '}
           （MIT）。本页为自研演示：不调用 PSD2Live、See-through、Nano Banana 或 Cubism SDK，不生成真实
            .moc3。示例角色由本应用代码绘制，非上游 E-chan 素材。
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <section className="flex flex-wrap items-center gap-2">
          {PIPELINE_STEPS.map((s) => (
            <Button
              key={s.id}
              size="sm"
              variant={step === s.id ? 'default' : 'outline'}
              onClick={() => setStep(s.id)}
            >
              {s.id + 1}. {s.title}
            </Button>
          ))}
          <Button
            size="sm"
            variant={autoPlay ? 'secondary' : 'outline'}
            onClick={() => setAutoPlay((v) => !v)}
          >
            {autoPlay ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {autoPlay ? '停止自动播放' : '自动播放'}
          </Button>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Card>
            <CardHeader>
              <CardTitle>{PIPELINE_STEPS[step]?.title}</CardTitle>
              <CardDescription>{PIPELINE_STEPS[step]?.desc}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              {step === 4 ? (
                <CharacterStage options={previewOptions} scale={1.05} />
              ) : (
                <CharacterStage
                  options={
                    step === 0
                      ? {
                          ...staticOptions,
                          aligned: true,
                          params: DEFAULT_PARAMS,
                        }
                      : staticOptions
                  }
                  scale={1.05}
                />
              )}

              {step === 0 && (
                <p className="text-muted-foreground text-center text-sm">
                  单张静态立绘输入。下游 Agent Skill 会将其拆为多层并绑定参数。
                </p>
              )}

              {step === 2 && (
                <div className="flex w-full flex-wrap gap-2">
                  <Button
                    onClick={() => setAligned(true)}
                    disabled={aligned}
                  >
                    自动对齐
                  </Button>
                  <div className="flex items-center gap-2 text-sm">
                    <Label>重叠检查</Label>
                    <Switch checked={overlapOn} onCheckedChange={setOverlapOn} />
                  </div>
                  <h3 className="w-full text-sm font-medium">轮廓 IoU</h3>
                  <p className="text-sm">
                    对齐前：<strong>{(iouBefore * 100).toFixed(1)}%</strong> → 对齐后：
                    <strong> {(aligned ? iouAfter : iouBefore) * 100}%</strong>
                    {aligned ? '' : '（点击自动对齐后应 ≈100%）'}
                  </p>
                  <div className="w-full border-t pt-3">
                    <p className="mb-2 text-sm font-medium">遮挡补全对比</p>
                    <p className="text-muted-foreground mb-2 text-xs">
                      隐藏前发，查看额发遮挡区域补全前（缺口）/ 后（完整）
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setVisibility((v) => ({ ...v, hairFront: false }))
                          setInpaintBefore(true)
                        }}
                      >
                        补全前
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setVisibility((v) => ({ ...v, hairFront: false }))
                          setInpaintBefore(false)
                        }}
                      >
                        补全后
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setVisibility((v) => ({ ...v, hairFront: true }))
                        }
                      >
                        恢复前发
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <ul className="w-full space-y-1 text-sm">
                  {PARAM_META.map((p) => (
                    <li key={p.key} className="flex justify-between border-b py-1">
                      <span>{p.label}</span>
                      <span className="text-muted-foreground font-mono text-xs">
                        {p.key}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {step === 4 && (
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => setNineOpen(true)}>
                    九宫格转头检查
                  </Button>
                  <div className="flex items-center gap-2">
                    <Label>待机动画</Label>
                    <Switch checked={idleAnim} onCheckedChange={setIdleAnim} />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            {(step === 1 || step === 2) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">图层列表</CardTitle>
                  <CardDescription>显示 / 隐藏、透明度、悬停高亮</CardDescription>
                </CardHeader>
                <CardContent className="max-h-[420px] space-y-2 overflow-y-auto">
                  {sortedLayers.map((layer) => (
                    <div
                      key={layer.id}
                      className="hover:bg-muted/60 flex items-center gap-2 rounded-lg p-1"
                      onMouseEnter={() => setHoverLayer(layer.id)}
                      onMouseLeave={() => setHoverLayer(null)}
                    >
                      <LayerThumb layerId={layer.id} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{layer.name}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <Switch
                            checked={visibility[layer.id]}
                            onCheckedChange={(c) =>
                              setVisibility((v) => ({
                                ...v,
                                [layer.id]: !!c,
                              }))
                            }
                          />
                          <Slider
                            min={0}
                            max={1}
                            step={0.05}
                            value={[opacity[layer.id]]}
                            onValueChange={(v) => {
                              const n = Array.isArray(v) ? v[0] : v
                              setOpacity((o) => ({
                                ...o,
                                [layer.id]: typeof n === 'number' ? n : 1,
                              }))
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {step === 4 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="size-4" />
                    参数面板
                  </CardTitle>
                  <CardDescription>
                    拖动暂停该参数自动动画；双击滑块轨道释放；可 wink 单眼
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button size="sm" variant="outline" onClick={releaseAll}>
                    全部释放
                  </Button>
                  {PARAM_META.map((meta) => (
                    <div key={meta.key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>{meta.label}</span>
                        <span className="font-mono">
                          {params[meta.key].toFixed(2)}
                          {held[meta.key] ? ' · 手动' : ''}
                        </span>
                      </div>
                      <div
                        onDoubleClick={() =>
                          setHeld((h) => {
                            const next = { ...h }
                            delete next[meta.key]
                            return next
                          })
                        }
                      >
                        <Slider
                          min={meta.min}
                          max={meta.max}
                          step={meta.step}
                          value={[params[meta.key]]}
                          onPointerDown={() =>
                            setHeld((h) => ({ ...h, [meta.key]: true }))
                          }
                          onValueChange={(v) => {
                            const n = Array.isArray(v) ? v[0] : v
                            setParam(
                              meta.key,
                              typeof n === 'number' ? n : meta.min,
                            )
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">导出说明</CardTitle>
                <CardDescription>真实 Live2D From Image 流水线产出</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground space-y-2 text-xs leading-relaxed">
                <ul className="list-inside list-disc space-y-1">
                  <li>
                    <code>.moc3</code> — Cubism 5 模型
                  </li>
                  <li>贴图集（各图层烘焙 PNG）</li>
                  <li>
                    <code>.model3.json</code> / <code>.physics3.json</code>
                  </li>
                  <li>VTube Studio 用文件夹与参数映射</li>
                </ul>
                <p className="text-foreground pt-2 text-sm">
                  本演示<strong>不生成</strong>上述文件，仅在浏览器中模拟分层、对齐与参数预览。
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <NinePoseGrid open={nineOpen} onClose={() => setNineOpen(false)} />
    </div>
  )
}