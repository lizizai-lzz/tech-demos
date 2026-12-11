import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  match,
  matchById,
  type SketchAlgorithm,
  type SketchMatch,
  type Stroke,
} from 'sketch-svg-match'
import { toast } from 'sonner'
import { IconGlyph } from '@/components/IconGlyph'
import { PrinciplePanel } from '@/components/PrinciplePanel'
import { SketchCanvas } from '@/components/SketchCanvas'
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
import { SAMPLE_LABELS, SAMPLE_STROKES, type SampleId } from '@/lib/sample-strokes'
import { useSketchIndex } from '@/lib/use-sketch-index'

const MATCH_LIMIT = 36

const ALGORITHMS: { value: SketchAlgorithm; label: string }[] = [
  { value: 'hybrid', label: 'hybrid（默认）' },
  { value: 'hog', label: 'hog' },
  { value: 'distance-grid', label: 'distance-grid' },
  { value: 'dhash', label: 'dhash' },
]

export default function App() {
  const [algorithm, setAlgorithm] = useState<SketchAlgorithm>('hybrid')
  const [mergeTabler, setMergeTabler] = useState(false)
  const [mirror, setMirror] = useState(false)
  const [rotate, setRotate] = useState(false)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [matches, setMatches] = useState<SketchMatch[]>([])
  const [queryMs, setQueryMs] = useState<number | null>(null)
  const [similarSourceId, setSimilarSourceId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [principleOpen, setPrincipleOpen] = useState(false)

  const { index, stats, loading, error } = useSketchIndex(algorithm, mergeTabler)

  const runMatch = useCallback((nextStrokes: Stroke[], byId: string | null = null) => {
    if (!index)
      return
    const t0 = performance.now()
    let result: SketchMatch[]
    if (byId) {
      result = matchById(index, byId, { limit: MATCH_LIMIT })
    }
    else if (nextStrokes.length === 0) {
      setMatches([])
      setQueryMs(null)
      setSimilarSourceId(null)
      return
    }
    else {
      result = match(index, nextStrokes, { limit: MATCH_LIMIT, mirror, rotate })
      setSimilarSourceId(null)
    }
    setQueryMs(performance.now() - t0)
    setMatches(result)
    if (result[0] && !selectedId)
      setSelectedId(result[0].id)
  }, [index, mirror, rotate, selectedId])

  useEffect(() => {
    if (!similarSourceId)
      runMatch(strokes)
  }, [index, mirror, rotate, strokes, similarSourceId, runMatch])

  const loadSample = (id: SampleId) => {
    const sample = SAMPLE_STROKES[id]
    setStrokes([...sample])
    setSimilarSourceId(null)
    setSelectedId(null)
    queueMicrotask(() => runMatch(sample))
  }

  const findSimilar = (id: string) => {
    setSelectedId(id)
    setSimilarSourceId(id)
    runMatch([], id)
  }

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      toast.success('已复制图标名', { description: id })
    }
    catch {
      toast.error('复制失败')
    }
  }

  const headerSubtitle = useMemo(() => {
    if (loading)
      return '正在构建 SKM1 索引…'
    if (error)
      return `索引错误：${error}`
    if (!stats)
      return ''
    return `共 ${stats.iconCount.toLocaleString('zh-CN')} 个图标 · SKM1 ${(stats.skm1Bytes / 1024).toFixed(1)} KB · 反序列化 ${stats.deserializeMs.toFixed(1)} ms`
  }, [loading, error, stats])

  return (
    <div className="bg-background text-foreground min-h-svh">
      <header className="border-border border-b px-4 py-6 md:px-8">
        <h1 className="text-2xl font-semibold tracking-tight">手绘草图找图标</h1>
        <p className="text-muted-foreground mt-2 max-w-3xl text-sm leading-relaxed">
          灵感来自 Anthony Fu 的
          {' '}
          <a
            className="text-primary underline-offset-4 hover:underline"
            href="https://github.com/antfu/sketch-svg-match"
            target="_blank"
            rel="noreferrer"
          >
            sketch-svg-match
          </a>
          。本页为自研 playground，基于该库在提交
          {' '}
          <code className="text-xs">9ee6baa</code>
          {' '}
          的 vendored 源码（非 npm 安装），全程本地匹配、无 AI。
        </p>
        <p className="text-muted-foreground mt-1 text-xs">{headerSubtitle}</p>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[minmax(0,340px)_1fr] md:px-8">
        <section className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">画板</CardTitle>
              <CardDescription>鼠标 / 触控绘制，坐标直接送入 match()</CardDescription>
            </CardHeader>
            <CardContent>
              <SketchCanvas
                strokes={strokes}
                onChange={(next) => {
                  setSimilarSourceId(null)
                  setStrokes(next)
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">示例笔迹</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(Object.keys(SAMPLE_STROKES) as SampleId[]).map(id => (
                <Button key={id} type="button" variant="secondary" size="sm" onClick={() => loadSample(id)}>
                  {SAMPLE_LABELS[id]}
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">匹配选项</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>描述符算法</Label>
                <Select
                  value={algorithm}
                  onValueChange={(v) => setAlgorithm(v as SketchAlgorithm)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALGORITHMS.map(a => (
                      <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="mirror">水平镜像不变</Label>
                <Switch id="mirror" checked={mirror} onCheckedChange={setMirror} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="rotate">90° 旋转不变</Label>
                <Switch id="rotate" checked={rotate} onCheckedChange={setRotate} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="merge">合并 Tabler 索引</Label>
                <Switch id="merge" checked={mergeTabler} onCheckedChange={setMergeTabler} />
              </div>
              <Button type="button" variant="outline" className="w-full" onClick={() => setPrincipleOpen(true)}>
                打开原理检视
              </Button>
            </CardContent>
          </Card>
        </section>

        <section>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-medium">匹配结果</h2>
            {queryMs != null && (
              <Badge variant="secondary">
                查询
                {' '}
                {queryMs.toFixed(2)}
                {' '}
                ms
              </Badge>
            )}
            {similarSourceId && (
              <Badge>
                相似于
                {' '}
                {similarSourceId}
              </Badge>
            )}
          </div>

          {loading && (
            <p className="text-muted-foreground text-sm">索引构建中，请稍候…</p>
          )}

          {!loading && strokes.length === 0 && !similarSourceId && (
            <p className="text-muted-foreground text-sm">绘制笔迹或点击示例，查看实时排序结果。</p>
          )}

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {matches.map(m => (
              <li key={m.id}>
                <button
                  type="button"
                  className={`border-border hover:bg-muted/50 flex w-full flex-col items-center gap-2 rounded-lg border p-3 text-left transition-colors ${selectedId === m.id ? 'ring-primary ring-2' : ''}`}
                  onClick={() => {
                    setSelectedId(m.id)
                    void copyId(m.id)
                  }}
                >
                  <IconGlyph id={m.id} size={40} />
                  <span className="w-full truncate text-center text-xs font-medium">{m.id}</span>
                  <span className="text-muted-foreground text-xs">
                    {(m.score * 100).toFixed(1)}
                    %
                  </span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-1 w-full text-xs"
                  onClick={(e) => {
                    e.stopPropagation()
                    findSimilar(m.id)
                  }}
                >
                  找相似
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <PrinciplePanel
        open={principleOpen}
        onOpenChange={setPrincipleOpen}
        strokes={strokes}
        selectedIconId={selectedId}
      />
    </div>
  )
}