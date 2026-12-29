import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, ImagePlus, Loader2, RefreshCw, Sparkles } from 'lucide-react'
import { CompareSlider, type CompareMode } from '@/components/CompareSlider'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { runDenoise } from '@/lib/denoise-client'
import type { InferBackend } from '@/workers/denoise.worker'
import { sampleImageBlob } from '@/lib/sample-image'
import { validateFile } from '@/lib/limits'

const backendLabel: Record<InferBackend, string> = {
  webgpu: 'WebGPU',
  wasm: 'WASM',
  'canvas-fallback': 'Canvas 后备（未运行 ESRGAN）',
}

export default function App() {
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null)
  const [afterUrl, setAfterUrl] = useState<string | null>(null)
  const [sourceBlob, setSourceBlob] = useState<Blob | null>(null)
  const [downPercent, setDownPercent] = useState(60)
  const [lam, setLam] = useState(0.001)
  const [compareMode, setCompareMode] = useState<CompareMode>('split')
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState('')
  const [lastDone, setLastDone] = useState('')
  const [backend, setBackend] = useState<InferBackend | null>(null)
  const [modelLoaded, setModelLoaded] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)

  const revoke = (url: string | null) => {
    if (url) URL.revokeObjectURL(url)
  }

  useEffect(() => () => revoke(beforeUrl), [beforeUrl])
  useEffect(() => () => revoke(afterUrl), [afterUrl])

  const setImage = useCallback((blob: Blob) => {
    validateFile(blob.size)
    revoke(beforeUrl)
    revoke(afterUrl)
    setBeforeUrl(URL.createObjectURL(blob))
    setAfterUrl(null)
    setSourceBlob(blob)
    setBackend(null)
    setModelLoaded(null)
    setError(null)
  }, [beforeUrl, afterUrl])

  const onFile = (file: File | undefined) => {
    if (!file?.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }
    setImage(file)
  }

  const runPipeline = async (overrides?: { down?: number; lam?: number }) => {
    if (!sourceBlob) return
    const d = overrides?.down ?? downPercent
    const l = overrides?.lam ?? lam
    setBusy(true)
    setError(null)
    setStage('准备中…')
    try {
      const result = await runDenoise(sourceBlob, d, l, setStage)
      revoke(afterUrl)
      setAfterUrl(URL.createObjectURL(result.blob))
      setBackend(result.backend)
      setModelLoaded(result.modelLoaded)
      const doneMsg = `完成，用时 ${result.elapsed.toFixed(1)}s`
      setStage(doneMsg)
      setLastDone(doneMsg)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const runSecondRound = async () => {
    if (!afterUrl) return
    const blob = await fetch(afterUrl).then((r) => r.blob())
    setSourceBlob(blob)
    setDownPercent(50)
    setLam(0.002)
    await runPipeline({ down: 50, lam: 0.002 })
  }

  const exportPng = () => {
    if (!afterUrl) return
    const a = document.createElement('a')
    a.href = afterUrl
    a.download = 'denoised.png'
    a.click()
  }

  const backendBadge = useMemo(() => {
    if (backend === null) return '尚未推理'
    return `${backendLabel[backend]}${modelLoaded ? ' · 模型已加载' : ''}`
  }, [backend, modelLoaded])

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      <header className="mb-8 space-y-2">
        <p className="text-sm text-muted-foreground">
          灵感来自{' '}
          <a
            className="text-primary underline-offset-2 hover:underline"
            href="https://x.com/CXP1080/status/2129905884272689284"
            target="_blank"
            rel="noreferrer"
          >
            gpt-anime-denoise
          </a>
          （上游 MIT · 浏览器移植 MIT）
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          二次元鳞纹去噪 · 本地对照台
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          自研 playground，非上游官方界面的逐像素复刻。图片仅在浏览器内处理，不上传服务器。
          默认：预缩 {downPercent}% → Real-ESRGAN anime → L0 λ={lam}。
        </p>
        <p className="text-xs text-muted-foreground">
          推理后端：<span className="font-medium text-foreground">{backendBadge}</span>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardContent className="space-y-4 pt-2">
            <CompareSlider
              beforeUrl={beforeUrl}
              afterUrl={afterUrl}
              mode={compareMode}
            />
            {(busy || lastDone) && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                {busy && <Loader2 className="size-4 animate-spin" />}
                {busy ? stage : lastDone}
              </p>
            )}
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>输入</CardTitle>
              <CardDescription>拖拽或选择本地图片</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-6 text-center text-sm hover:bg-muted/50">
                <ImagePlus className="size-5 text-muted-foreground" />
                <span>选择图片</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </label>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => sampleImageBlob().then(setImage)}
              >
                载入程序生成样张
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>参数</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="down">预缩比例 {downPercent}%</Label>
                <input
                  id="down"
                  type="range"
                  min={30}
                  max={90}
                  value={downPercent}
                  onChange={(e) => setDownPercent(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lam">L0 λ（{lam}）</Label>
                <input
                  id="lam"
                  type="range"
                  min={0}
                  max={0.005}
                  step={0.0001}
                  value={lam}
                  onChange={(e) => setLam(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {(['split', 'before', 'after'] as CompareMode[]).map((m) => (
                  <Button
                    key={m}
                    type="button"
                    size="sm"
                    variant={compareMode === m ? 'default' : 'outline'}
                    onClick={() => setCompareMode(m)}
                  >
                    {m === 'split' ? '对比' : m === 'before' ? '原图' : '结果'}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-2 pt-4">
              <Button
                type="button"
                disabled={!sourceBlob || busy}
                onClick={() => runPipeline()}
              >
                <Sparkles className="size-4" />
                运行去噪
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={!afterUrl || busy}
                onClick={runSecondRound}
              >
                <RefreshCw className="size-4" />
                再跑一轮（50% / λ=0.002）
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!afterUrl}
                onClick={exportPng}
              >
                <Download className="size-4" />
                导出 PNG
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}