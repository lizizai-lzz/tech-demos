import { toSVG, type Hand, type Page } from 'lekhak-gpt'
import {
  Download,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Toaster } from '@/components/ui/sonner'
import { drawPage } from '@/lib/canvas-draw'
import {
  BUILTIN_FONTS,
  builtinById,
  type BuiltinFontId,
} from '@/lib/fonts'
import {
  animationMsFromElapsed,
  msFromProgress,
  progressFromMs,
} from '@/lib/playback'
import { checkLatinText } from '@/lib/validation'
import type { WorkerInbound, WorkerOutbound } from '@/worker/lekhak.worker'
import LekhakWorker from '@/worker/lekhak.worker?worker'

const DEFAULT_TEXT = 'Hello there\nHave a nice day'
const SPEEDS = [0.5, 1, 2, 4] as const

type Phase = 'idle' | 'loading-model' | 'writing' | 'ready' | 'error'

export default function App() {
  const [text, setText] = useState(DEFAULT_TEXT)
  const [builtinFontId, setBuiltinFontId] = useState<BuiltinFontId>('caveat')
  const [customFont, setCustomFont] = useState<{
    name: string
    bytes: ArrayBuffer
    family: string
  } | null>(null)
  const [hand, setHand] = useState<Hand>('natural')
  const [seed, setSeed] = useState(0)
  const [tries, setTries] = useState(8)
  const [fontSize, setFontSize] = useState(96)
  const [speed, setSpeed] = useState(1)
  const [showStrokeOrder, setShowStrokeOrder] = useState(true)
  const [colorizeStrokes, setColorizeStrokes] = useState(true)

  const [phase, setPhase] = useState<Phase>('loading-model')
  const [engine, setEngine] = useState<string>('—')
  const [writeMs, setWriteMs] = useState<number | null>(null)
  const [strokeCount, setStrokeCount] = useState<number | null>(null)
  const [latinWarning, setLatinWarning] = useState<string | null>(null)

  const [page, setPage] = useState<Page | null>(null)
  const [playing, setPlaying] = useState(false)
  const [currentMs, setCurrentMs] = useState(0)
  const pausedAtRef = useRef(0)
  const playStartRef = useRef(0)
  const rafRef = useRef(0)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const workerRef = useRef<Worker | null>(null)

  const activeFont = useMemo(() => {
    if (customFont) {
      return {
        label: customFont.name,
        cssFamily: customFont.family,
        path: null as string | null,
      }
    }
    const b = builtinById(builtinFontId)
    return { label: b.label, cssFamily: b.cssFamily, path: b.path }
  }, [builtinFontId, customFont])

  useEffect(() => {
    const check = checkLatinText(text)
    setLatinWarning(check.ok ? null : check.message)
  }, [text])

  useEffect(() => {
    for (const f of BUILTIN_FONTS) {
      const id = `font-${f.id}`
      if (document.getElementById(id)) continue
      const style = document.createElement('style')
      style.id = id
      style.textContent = `@font-face{font-family:'${f.cssFamily}';src:url('${f.path}');}`
      document.head.appendChild(style)
    }
  }, [])

  useEffect(() => {
    if (!customFont) return
    const id = 'font-custom'
    let style = document.getElementById(id) as HTMLStyleElement | null
    if (!style) {
      style = document.createElement('style')
      style.id = id
      document.head.appendChild(style)
    }
    const blob = new Blob([customFont.bytes], { type: 'font/ttf' })
    const url = URL.createObjectURL(blob)
    style.textContent = `@font-face{font-family:'${customFont.family}';src:url('${url}');}`
    return () => URL.revokeObjectURL(url)
  }, [customFont])

  const redraw = useCallback(
    (t: number) => {
      const canvas = canvasRef.current
      if (!canvas || !page) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      drawPage(ctx, canvas.width, canvas.height, page, t, {
        colorizeStrokes,
        showStrokeOrder,
      })
    },
    [page, colorizeStrokes, showStrokeOrder],
  )

  useEffect(() => {
    redraw(currentMs)
  }, [currentMs, redraw])

  const stopLoop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
  }

  const tick = useCallback(() => {
    if (!page) return
    const elapsed = performance.now() - playStartRef.current
    const t = animationMsFromElapsed(elapsed, speed, pausedAtRef.current)
    const clamped = Math.min(page.duration, t)
    setCurrentMs(clamped)
    if (clamped >= page.duration) {
      setPlaying(false)
      pausedAtRef.current = page.duration
      return
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [page, speed])

  useEffect(() => {
    if (!playing) {
      stopLoop()
      return
    }
    playStartRef.current = performance.now()
    rafRef.current = requestAnimationFrame(tick)
    return () => stopLoop()
  }, [playing, tick])

  useEffect(() => {
    const worker = new LekhakWorker()
    workerRef.current = worker
    worker.onmessage = (ev: MessageEvent<WorkerOutbound>) => {
      const data = ev.data
      if (data.type === 'ready') {
        setEngine(data.engine)
        setPhase('idle')
        toast.success(`模型已加载，引擎：${data.engine.toUpperCase()}`)
        return
      }
      if (data.type === 'error') {
        setPhase('error')
        toast.error(data.message)
        return
      }
      if (data.type === 'writeDone') {
        setPage(data.page)
        setWriteMs(data.ms)
        setEngine(data.engine)
        setStrokeCount(data.strokeCount)
        setPhase('ready')
        pausedAtRef.current = 0
        setCurrentMs(0)
        setPlaying(true)
        toast.success(
          `书写完成：${data.strokeCount} 笔，耗时 ${(data.ms / 1000).toFixed(1)} 秒（${data.engine.toUpperCase()}）`,
        )
      }
    }
    worker.postMessage({ type: 'init', useGpu: true } satisfies WorkerInbound)
    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  const fetchFontBytes = async (): Promise<ArrayBuffer> => {
    if (customFont) return customFont.bytes.slice(0)
    const path = builtinById(builtinFontId).path
    const res = await fetch(path)
    if (!res.ok) throw new Error('无法加载字体文件')
    return res.arrayBuffer()
  }

  const handleWrite = async () => {
    const check = checkLatinText(text)
    if (!check.ok) {
      toast.error(check.message)
      return
    }
    const worker = workerRef.current
    if (!worker) return
    setPhase('writing')
    setPlaying(false)
    stopLoop()
    try {
      const fontBytes = await fetchFontBytes()
      worker.postMessage({
        type: 'write',
        text,
        fontBytes,
        size: fontSize,
        hand,
        tries,
        seed,
      } satisfies WorkerInbound)
    } catch (e) {
      setPhase('error')
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const handleReplay = () => {
    if (!page) return
    pausedAtRef.current = 0
    setCurrentMs(0)
    setPlaying(true)
  }

  const handlePauseToggle = () => {
    if (!page) return
    if (playing) {
      pausedAtRef.current = currentMs
      setPlaying(false)
    } else {
      if (currentMs >= page.duration) pausedAtRef.current = 0
      else pausedAtRef.current = currentMs
      setPlaying(true)
    }
  }

  const handleProgressChange = (values: number | readonly number[]) => {
    if (!page) return
    const arr = Array.isArray(values) ? values : [values]
    const p = (arr[0] ?? 0) / 100
    const ms = msFromProgress(p, page.duration)
    pausedAtRef.current = ms
    setCurrentMs(ms)
    setPlaying(false)
  }

  const handleExportSvg = () => {
    if (!page) {
      toast.error('请先完成一次书写')
      return
    }
    const svg = toSVG(page, { color: '#1b1b1f', background: '#ffffff', padding: page.xHeight })
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lekhak-handwriting-${Date.now()}.svg`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('已下载 SVG')
  }

  const onUploadFont = async (file: File | null) => {
    if (!file) return
    const lower = file.name.toLowerCase()
    if (!lower.endsWith('.ttf') && !lower.endsWith('.otf')) {
      toast.error('请上传 .ttf 或 .otf 字体文件')
      return
    }
    const bytes = await file.arrayBuffer()
    const family = `UploadedFont_${Date.now()}`
    setCustomFont({ name: file.name, bytes, family })
    setBuiltinFontId('caveat')
    toast.success(`已加载字体：${file.name}`)
  }

  const progressPercent = page
    ? progressFromMs(currentMs, page.duration) * 100
    : 0

  const busy = phase === 'loading-model' || phase === 'writing'

  return (
    <div className="min-h-svh bg-background text-foreground">
      <Toaster />
      <header className="border-b border-border/60 bg-card/50">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6">
          <MotioningTitle />
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            基于{' '}
            <a
              className="text-primary underline-offset-2 hover:underline"
              href="https://github.com/vijayksingh/lekhak-gpt"
              target="_blank"
              rel="noreferrer"
            >
              vijayksingh/lekhak-gpt
            </a>{' '}
            （MIT）。本页在浏览器本地运行真实的 lekhak-GPT 模型（WebAssembly / WebGPU），将字体与拉丁文字转为钢笔笔画并逐笔动画书写。
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,340px)_1fr]">
        <aside className="flex flex-col gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">文本与字体</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="text">书写内容（拉丁字母）</Label>
                <textarea
                  id="text"
                  className="min-h-[100px] w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  spellCheck={false}
                />
                {latinWarning ? (
                  <p className="text-xs text-amber-700 dark:text-amber-400">{latinWarning}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">按 Enter 换行；仅适合拉丁字母书写。</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>内置字体</Label>
                <Select
                  value={customFont ? 'custom' : builtinFontId}
                  onValueChange={(v) => {
                    if (v === 'custom') return
                    setCustomFont(null)
                    setBuiltinFontId(v as BuiltinFontId)
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BUILTIN_FONTS.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.label}
                      </SelectItem>
                    ))}
                    {customFont ? (
                      <SelectItem value="custom">已上传：{customFont.name}</SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="font-upload">上传字体 (.ttf / .otf)</Label>
                <div className="flex gap-2">
                  <Input
                    id="font-upload"
                    type="file"
                    accept=".ttf,.otf,font/ttf,font/otf"
                    className="text-xs"
                    onChange={(e) => onUploadFont(e.target.files?.[0] ?? null)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="上传提示"
                    title="选择本地字体文件"
                  >
                    <Upload className="size-4" />
                  </Button>
                </div>
              </div>

              <Button
                className="w-full"
                disabled={busy || Boolean(latinWarning)}
                onClick={() => void handleWrite()}
              >
                <Sparkles className="size-4" />
                {phase === 'writing' ? '书写中…' : '书写'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">书写参数</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>笔触风格 hand</Label>
                  <Select value={hand} onValueChange={(v) => setHand(v as Hand)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="exact">exact（贴字形）</SelectItem>
                      <SelectItem value="natural">natural（自然）</SelectItem>
                      <SelectItem value="loose">loose（更随意）</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>候选 tries</Label>
                  <Select
                    value={String(tries)}
                    onValueChange={(v) => setTries(Number(v))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1（最快）</SelectItem>
                      <SelectItem value="8">8（默认质量）</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label>seed（换一种写法）— {seed}</Label>
                <Slider
                  min={0}
                  max={32}
                  value={[seed]}
                  onValueChange={(v) => setSeed(Array.isArray(v) ? (v[0] ?? 0) : v)}
                />
              </div>

              <div className="space-y-1">
                <Label>字号 — {fontSize}</Label>
                <Slider
                  min={48}
                  max={160}
                  value={[fontSize]}
                  onValueChange={(v) => setFontSize(Array.isArray(v) ? (v[0] ?? 96) : v)}
                />
              </div>

              <MotionChecks
                showStrokeOrder={showStrokeOrder}
                setShowStrokeOrder={setShowStrokeOrder}
                colorizeStrokes={colorizeStrokes}
                setColorizeStrokes={setColorizeStrokes}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">状态</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2 text-sm">
              <Badge variant="outline">引擎 {engine.toUpperCase()}</Badge>
              {writeMs != null ? (
                <Badge variant="secondary">推理 {(writeMs / 1000).toFixed(1)} 秒</Badge>
              ) : null}
              {strokeCount != null ? (
                <Badge variant="secondary">{strokeCount} 笔画</Badge>
              ) : null}
              <Badge variant="outline">{phaseLabel(phase)}</Badge>
            </CardContent>
          </Card>
        </aside>

        <section className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <PreviewPanel title="排版对照（原字体）" fontFamily={activeFont.cssFamily}>
              <p
                className="whitespace-pre-wrap text-2xl leading-relaxed"
                style={{ fontFamily: `'${activeFont.cssFamily}', cursive` }}
              >
                {text}
              </p>
            </PreviewPanel>
            <PreviewPanel title="手写动画（lekhak-GPT）">
              <canvas
                ref={canvasRef}
                width={1200}
                height={420}
                className="h-auto w-full rounded-md border border-border bg-white"
              />
            </PreviewPanel>
          </div>

          <Card>
            <CardContent className="flex flex-col gap-3 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!page}
                  onClick={handlePauseToggle}
                >
                  {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                  {playing ? '暂停' : '播放'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!page}
                  onClick={handleReplay}
                >
                  <RotateCcw className="size-4" />
                  重播
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!page}
                  onClick={handleExportSvg}
                >
                  <Download className="size-4" />
                  导出 SVG
                </Button>
                <div className="ml-auto flex flex-wrap gap-1">
                  {SPEEDS.map((s) => (
                    <Button
                      key={s}
                      type="button"
                      size="sm"
                      variant={speed === s ? 'default' : 'ghost'}
                      disabled={!page}
                      onClick={() => setSpeed(s)}
                    >
                      {s}×
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">进度</Label>
                <Slider
                  min={0}
                  max={100}
                  step={0.1}
                  disabled={!page}
                  value={[progressPercent]}
                  onValueChange={handleProgressChange}
                />
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  )
}

function MotioningTitle() {
  return (
    <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
      lekhak-GPT 手写书写台
      <Badge variant="secondary">本地 WASM / WebGPU</Badge>
    </h1>
  )
}

function PreviewPanel({
  title,
  children,
  fontFamily: _fontFamily,
}: {
  title: string
  children: ReactNode
  fontFamily?: string
}) {
  return (
    <Card className="min-h-[220px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function MotionChecks({
  showStrokeOrder,
  setShowStrokeOrder,
  colorizeStrokes,
  setColorizeStrokes,
}: {
  showStrokeOrder: boolean
  setShowStrokeOrder: (v: boolean) => void
  colorizeStrokes: boolean
  setColorizeStrokes: (v: boolean) => void
}) {
  return (
    <div className="flex flex-col gap-2 text-xs text-muted-foreground">
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={showStrokeOrder}
          onChange={(e) => setShowStrokeOrder(e.target.checked)}
        />
        显示笔顺编号
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={colorizeStrokes}
          onChange={(e) => setColorizeStrokes(e.target.checked)}
        />
        笔画按顺序着色
      </label>
    </div>
  )
}

function phaseLabel(phase: Phase): string {
  switch (phase) {
    case 'loading-model':
      return '加载模型'
    case 'writing':
      return '书写中'
    case 'ready':
      return '可播放'
    case 'error':
      return '出错'
    default:
      return '待命'
  }
}