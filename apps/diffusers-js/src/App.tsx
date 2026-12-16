import { Download, Loader2, Sparkles, ZoomIn } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useDiffusionWorkbench } from '@/hooks/useDiffusionWorkbench'
import { formatGallerySummary } from '@/lib/gallery-format'
import {
  EXAMPLE_PROMPTS,
  SIZE_PRESETS,
  type SizePreset,
} from '@/lib/models'

const PROMPT_LABELS = ['冰盆景', '京都秋', '悬崖灯塔', '蒸汽飞艇'] as const

function App() {
  const wb = useDiffusionWorkbench()
  const [prompt, setPrompt] = useState<string>(EXAMPLE_PROMPTS[0])
  const [size, setSize] = useState<SizePreset>(512)
  const [steps, setSteps] = useState(wb.defaultSteps)
  const [seedText, setSeedText] = useState('0')

  const loadedLabel =
    wb.loadedKind === 'txt2img'
      ? 'Bonsai 文生图已加载'
      : wb.loadedKind === 'upscale'
        ? 'Kandinsky 超分已加载'
        : '模型未加载'

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6">
          <h1 className="text-2xl font-semibold tracking-tight">
            Diffusers.js 本地生成工作台
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            基于{' '}
            <a
              className="underline underline-offset-2"
              href="https://github.com/huggingface/diffusers.js"
              target="_blank"
              rel="noreferrer"
            >
              huggingface/diffusers.js
            </a>
            （Apache-2.0）。扩散推理在你的浏览器本地通过 WebGPU
            完成，提示词与生成内容不经过本演示服务器。
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={wb.availability.ok ? 'default' : 'destructive'}>
              {wb.availability.checked
                ? wb.availability.ok
                  ? 'WebGPU 可用'
                  : 'WebGPU 不可用'
                : '正在检测 WebGPU…'}
            </Badge>
            <Badge variant="outline">{loadedLabel}</Badge>
          </div>
          {!wb.availability.ok && wb.availability.reason ? (
            <p className="text-sm text-destructive">{wb.availability.reason}</p>
          ) : null}
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,340px)_1fr]">
        <aside className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">模型</CardTitle>
              <CardDescription>
                首次需从 Hugging Face Hub 下载权重（Bonsai 约 3.9 GB，超分约 4.4
                GB），浏览器会缓存。
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button
                type="button"
                disabled={wb.busy || !wb.availability.ok}
                onClick={() => void wb.loadTxt2ImgModel()}
              >
                {wb.busy && wb.loadedKind !== 'upscale' ? (
                  <Loader2 className="animate-spin" />
                ) : null}
                加载 Bonsai 文生图
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={wb.busy}
                onClick={() => void wb.loadUpscaleModel()}
              >
                仅加载 Kandinsky 超分
              </Button>
              {wb.loadElapsedMs > 0 && wb.busy ? (
                <p className="text-xs text-muted-foreground">
                  已用 {(wb.loadElapsedMs / 1000).toFixed(1)} s
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">文生图参数</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="prompt">提示词（可用英文）</Label>
                <Textarea
                  id="prompt"
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={wb.busy}
                />
                <div className="flex flex-wrap gap-1">
                  {EXAMPLE_PROMPTS.map((ex, i) => (
                    <Button
                      key={ex}
                      type="button"
                      size="xs"
                      variant="secondary"
                      disabled={wb.busy}
                      onClick={() => setPrompt(ex)}
                    >
                      {PROMPT_LABELS[i] ?? `示例 ${i + 1}`}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>边长</Label>
                  <Select
                    value={String(size)}
                    onValueChange={(v) => {
                      if (v) setSize(Number(v) as SizePreset)
                    }}
                    disabled={wb.busy}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SIZE_PRESETS.map((s) => (
                        <SelectItem key={s} value={String(s)}>
                          {s} × {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="steps">步数</Label>
                  <Input
                    id="steps"
                    type="number"
                    min={1}
                    max={20}
                    value={steps}
                    onChange={(e) => setSteps(Number(e.target.value))}
                    disabled={wb.busy}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="seed">Seed（留空随机）</Label>
                <div className="flex gap-2">
                  <Input
                    id="seed"
                    value={seedText}
                    onChange={(e) => setSeedText(e.target.value)}
                    disabled={wb.busy}
                    placeholder="例如 0"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={wb.busy}
                    onClick={() => setSeedText('')}
                  >
                    随机
                  </Button>
                </div>
              </div>

              <Button
                type="button"
                className="w-full"
                disabled={wb.busy}
                onClick={() =>
                  void wb.generate({ prompt, size, steps, seedText }).then((s) => {
                    if (typeof s === 'number') setSeedText(String(s))
                  })
                }
              >
                {wb.busy ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Sparkles />
                )}
                生成图片
              </Button>

              <Button
                type="button"
                className="w-full"
                variant="secondary"
                disabled={wb.busy || !wb.selectedId}
                onClick={() => void wb.upscaleSelected(4)}
              >
                {wb.busy ? <Loader2 className="animate-spin" /> : <ZoomIn />}
                2× 超分（选中图）
              </Button>
            </CardContent>
          </Card>

          <p
            id="workbench-status"
            className="text-xs leading-relaxed text-muted-foreground"
          >
            {wb.status}
          </p>
        </aside>

        <section className="space-y-4">
          {wb.compareUrls ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">超分对照</CardTitle>
                <CardDescription>左：原图 · 右：2× Kandinsky ImageSR</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                <figure className="space-y-1">
                  <figcaption className="text-xs text-muted-foreground">
                    原图
                  </figcaption>
                  <img
                    src={wb.compareUrls.original}
                    alt="原图"
                    className="preview-stage w-full rounded-lg border object-contain"
                  />
                </figure>
                <figure className="space-y-1">
                  <figcaption className="text-xs text-muted-foreground">
                    超分后
                  </figcaption>
                  <img
                    src={wb.compareUrls.upscaled}
                    alt="超分结果"
                    className="preview-stage w-full rounded-lg border object-contain"
                  />
                </figure>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">本次会话画廊</CardTitle>
              <CardDescription>点击选择；可下载 PNG。</CardDescription>
            </CardHeader>
            <CardContent>
              {wb.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  尚无生成结果。加载模型后输入提示词并点击「生成图片」。
                </p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {wb.items.map((item) => {
                    const selected = item.id === wb.selectedId
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`group w-full rounded-xl border p-2 text-left transition-colors ${
                            selected ? 'border-primary ring-2 ring-primary/30' : ''
                          }`}
                          onClick={() => wb.setSelectedId(item.id)}
                        >
                          <img
                            src={item.objectUrl}
                            alt={item.prompt ?? '生成图'}
                            className="preview-stage aspect-square w-full rounded-lg object-contain"
                          />
                          <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                            {item.prompt ?? '（超分结果）'}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                            {formatGallerySummary(item)}
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="mt-1"
                            onClick={(e) => {
                              e.stopPropagation()
                              void wb.downloadItem(item.id)
                            }}
                          >
                            <Download />
                            下载
                          </Button>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  )
}

export default App