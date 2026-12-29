import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Download,
  Loader2,
  Play,
  RotateCcw,
  Boxes,
  ImageIcon,
  FileCode2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Viewport3D } from '@/components/Viewport3D'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toArrayBuffer } from '@/lib/bytes'
import { downloadBytes, downloadText } from '@/lib/download'
import { pickFocusInvariants, SCULTA_PRESETS, type PresetId } from '@/lib/presets'
import { getScultaEngine } from '@/lib/sculta-engine'
import { runScultaEval, type EvalSuccess } from '@/lib/sculta-eval'

type PreviewTab = 'viewport' | 'svg' | 'png'

export default function App() {
  const [presetId, setPresetId] = useState<PresetId>('flange')
  const preset = useMemo(
    () => SCULTA_PRESETS.find((p) => p.id === presetId) ?? SCULTA_PRESETS[0],
    [presetId],
  )
  const [code, setCode] = useState(preset.code)
  const [running, setRunning] = useState(false)
  const [engineReady, setEngineReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<EvalSuccess | null>(null)
  const [previewTab, setPreviewTab] = useState<PreviewTab>('viewport')
  const [wireframe, setWireframe] = useState(false)
  const [resetToken, setResetToken] = useState(0)

  const invariants = useMemo(() => {
    if (!result) return null
    return pickFocusInvariants(result.parts, preset.focusPart)
  }, [result, preset.focusPart])

  const pngUrl = useMemo(() => {
    if (!result?.artifacts.png) return null
    const blob = new Blob([toArrayBuffer(result.artifacts.png)], { type: 'image/png' })
    return URL.createObjectURL(blob)
  }, [result?.artifacts.png])

  useEffect(() => {
    return () => {
      if (pngUrl) URL.revokeObjectURL(pngUrl)
    }
  }, [pngUrl])

  useEffect(() => {
    getScultaEngine()
      .then(() => setEngineReady(true))
      .catch((e) => {
        setError(e instanceof Error ? e.message : String(e))
        toast.error('WASM 引擎加载失败')
      })
  }, [])

  const runEval = useCallback(async () => {
    if (!engineReady) {
      toast.message('正在加载 Sculta WASM…')
      return
    }
    setRunning(true)
    setError(null)
    try {
      const engine = await getScultaEngine()
      const evalResult = runScultaEval(engine, {
        code,
        sceneExport: preset.sceneExport,
        focusPart: preset.focusPart,
      })
      if (!evalResult.ok) {
        setError(evalResult.message)
        toast.error('求值失败')
        return
      }
      setResult(evalResult)
      toast.success(`求值完成（${evalResult.elapsedMs.toFixed(1)} ms）`)
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      setError(message)
      toast.error(message)
    } finally {
      setRunning(false)
    }
  }, [code, engineReady, preset.focusPart, preset.sceneExport])

  useEffect(() => {
    if (!engineReady) return
    void runEval()
    // 仅在引擎就绪或切换预设时自动求值；手动改脚本不触发
    // eslint-disable-next-line react-hooks/exhaustive-deps -- presetId 是故意的触发键
  }, [engineReady, presetId])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault()
        void runEval()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [runEval])

  const onPresetChange = (id: PresetId) => {
    const next = SCULTA_PRESETS.find((p) => p.id === id)
    if (!next) return
    setPresetId(id)
    setCode(next.code)
    setPreviewTab('viewport')
  }

  const exportBase = preset.id

  return (
    <div className="bg-background text-foreground min-h-dvh">
      <header className="border-border flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-6">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Sculta Studio</h1>
          <p className="text-muted-foreground text-sm">浏览器内 Sculta-Pipe 参数化 3D 建模工作台</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {result && (
            <Badge variant="secondary" className="font-mono text-xs">
              求值 {result.elapsedMs.toFixed(1)} ms
            </Badge>
          )}
          {invariants && (
            <Badge variant={invariants.watertight ? 'secondary' : 'destructive'}>
              水密 {invariants.watertight ? '是' : '否'}
            </Badge>
          )}
          {invariants && (
            <Badge variant={invariants.non_manifold_edges === 0 ? 'secondary' : 'destructive'}>
              非流形边 {invariants.non_manifold_edges}
            </Badge>
          )}
          {invariants && (
            <Badge variant="outline" className="font-mono">
              体积 {invariants.volume.toFixed(3)}
              {invariants.part ? `（${invariants.part}）` : ''}
            </Badge>
          )}
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-4 p-4 lg:grid-cols-[minmax(300px,380px)_1fr] lg:p-6">
        <Card className="flex flex-col">
          <CardHeader className="gap-2 pb-3">
            <CardTitle className="text-base">Sculta-Pipe 脚本</CardTitle>
            <CardDescription>选择预设或编辑脚本，点击运行或按 Ctrl/Cmd + Enter</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-3">
            <div className="space-y-2">
              <Label htmlFor="preset">模型预设</Label>
              <Select value={presetId} onValueChange={(v) => onPresetChange(v as PresetId)}>
                <SelectTrigger id="preset" className="w-full min-w-0">
                  <SelectValue placeholder="选择预设">{preset.label}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SCULTA_PRESETS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-muted-foreground text-xs">{preset.description}</p>
            </div>

            <Textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              className="min-h-[320px] flex-1 resize-y"
              aria-label="Sculta-Pipe 编辑器"
            />

            <Button onClick={() => void runEval()} disabled={running || !engineReady} className="w-full">
              {running ? <Loader2 className="animate-spin" /> : <Play />}
              {running ? '求值中…' : '运行求值'}
            </Button>

            {error && (
              <pre className="border-destructive/40 bg-destructive/5 text-destructive rounded-lg border p-3 font-mono text-xs whitespace-pre-wrap">
                {error}
              </pre>
            )}
          </CardContent>
        </Card>

        <Card className="flex min-h-[520px] flex-col">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-base">预览与导出</CardTitle>
              <CardDescription>Three.js 交互视口、工程 SVG、零 GPU 棚拍 PNG</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="bg-muted flex rounded-lg p-0.5">
                {(
                  [
                    ['viewport', '3D 视口', Boxes],
                    ['svg', '工程图 SVG', FileCode2],
                    ['png', '棚拍 PNG', ImageIcon],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <Button
                    key={id}
                    size="sm"
                    variant={previewTab === id ? 'secondary' : 'ghost'}
                    onClick={() => setPreviewTab(id)}
                  >
                    <Icon />
                    {label}
                  </Button>
                ))}
              </div>
              {previewTab === 'viewport' && (
                <>
                  <div className="flex items-center gap-2 px-1">
                    <Switch
                      id="wireframe"
                      checked={wireframe}
                      onCheckedChange={setWireframe}
                    />
                    <Label htmlFor="wireframe" className="text-xs">
                      线框
                    </Label>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setResetToken((t) => t + 1)}>
                    <RotateCcw />
                    重置视角
                  </Button>
                </>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-3">
            <div className="relative min-h-[360px] flex-1">
              {previewTab === 'viewport' && (
                <Viewport3D
                  glb={result?.artifacts.glb}
                  wireframe={wireframe}
                  resetToken={resetToken}
                />
              )}
              {previewTab === 'svg' && result?.artifacts.svg && (
                <div
                  className="bg-white h-full min-h-[360px] overflow-auto rounded-lg border border-border p-2 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: result.artifacts.svg }}
                />
              )}
              {previewTab === 'png' && pngUrl && (
                <div className="bg-muted/40 flex h-full min-h-[360px] items-center justify-center rounded-lg border border-border p-3">
                  <img src={pngUrl} alt="Sculta 棚拍预览" className="max-h-full max-w-full rounded-md shadow-sm" />
                </div>
              )}
              {previewTab !== 'viewport' && !result && (
                <EmptyPreview message="先运行求值以生成预览" />
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!result}
                onClick={() =>
                  result && downloadBytes(result.artifacts.glb, `${exportBase}.glb`, 'model/gltf-binary')
                }
              >
                <Download /> GLB
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!result}
                onClick={() =>
                  result && downloadBytes(result.artifacts.stl, `${exportBase}.stl`, 'model/stl')
                }
              >
                <Download /> STL
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!result}
                onClick={() =>
                  result && downloadBytes(result.artifacts.obj, `${exportBase}.obj`, 'text/plain')
                }
              >
                <Download /> OBJ
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!result}
                onClick={() => result && downloadText(result.artifacts.svg, `${exportBase}.svg`)}
              >
                <Download /> SVG
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

function EmptyPreview({ message }: { message: string }) {
  return (
    <div className="text-muted-foreground flex h-full min-h-[360px] items-center justify-center rounded-lg border border-dashed border-border text-sm">
      {message}
    </div>
  )
}