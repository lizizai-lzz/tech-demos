import { useState } from 'react'
import { Download, Eye, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { usePdfLab } from '../context/PdfLabContext'
import { normalizePageRange } from '../lib/page-range'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { toArrayBuffer } from '../lib/buffer'
import type { OpsResult } from '../lib/worker-messages'
import { downloadBlob, formatBytes } from '../lib/utils'

export function PageOpsTab() {
  const { document, lastHtmlPdf, loadBytes, setActiveTab, loadSample, send, workerBusy: busy } = usePdfLab()
  const [rotateBy, setRotateBy] = useState<90 | 180 | 270>(90)
  const [pageKeep, setPageKeep] = useState('1')
  const [mergeSample, setMergeSample] = useState(true)
  const [mergeHtml, setMergeHtml] = useState(false)
  const [lastMs, setLastMs] = useState<number | null>(null)
  const [lastPages, setLastPages] = useState<number | null>(null)
  const [lastSize, setLastSize] = useState<number | null>(null)
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null)

  const baseBytes = document?.bytes

  async function fetchSampleBytes(): Promise<Uint8Array> {
    const res = await fetch('/pdfblood/print.pdf')
    if (!res.ok) throw new Error('无法加载 print.pdf')
    return new Uint8Array(await res.arrayBuffer())
  }

  async function applyResult(res: OpsResult) {
    const bytes = new Uint8Array(res.pdfBytes)
    setResultBytes(bytes)
    setLastMs(res.ms)
    setLastPages(res.pageCount)
    setLastSize(res.sizeBytes)
    await loadBytes(bytes, 'ops-result.pdf')
  }

  async function doRotate() {
    if (!baseBytes) {
      toast.error('请先在 Read 面板加载 PDF')
      return
    }
    const res = await send({ type: 'rotate', bytes: toArrayBuffer(baseBytes), by: rotateBy })
    if (!res.ok) {
      toast.error(res.error)
      return
    }
    if (res.kind === 'rotate') await applyResult(res)
    toast.success('旋转完成')
  }

  async function doSelectPages() {
    if (!baseBytes) {
      toast.error('请先在 Read 面板加载 PDF')
      return
    }
    let keep: string
    try {
      keep = normalizePageRange(pageKeep)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '页码范围无效')
      return
    }
    const res = await send({
      type: 'selectPages',
      bytes: toArrayBuffer(baseBytes),
      keep,
    })
    if (!res.ok) {
      toast.error(res.error)
      return
    }
    if (res.kind === 'selectPages') await applyResult(res)
    toast.success('选页完成')
  }

  async function doMerge() {
    if (!baseBytes) {
      toast.error('请先在 Read 面板加载 PDF')
      return
    }
    const parts: Uint8Array[] = [baseBytes]
    try {
      if (mergeSample) parts.push(await fetchSampleBytes())
      if (mergeHtml) {
        if (!lastHtmlPdf) throw new Error('请先在 HTML 面板生成 PDF')
        parts.push(lastHtmlPdf)
      }
      if (parts.length < 2) {
        toast.error('请至少再选一个要合并的文档')
        return
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '合并源加载失败')
      return
    }
    const buffers = parts.map((p) => toArrayBuffer(p))
    const res = await send({ type: 'merge', parts: buffers })
    if (!res.ok) {
      toast.error(res.error)
      return
    }
    if (res.kind === 'merge') await applyResult(res)
    toast.success('合并完成')
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>当前文档</CardTitle>
          <CardDescription>
            {document ? `${document.name} · ${document.pageCount} 页 · ${formatBytes(document.sizeBytes)}` : '尚未加载 — 将自动尝试加载示例'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!document && (
            <Button type="button" variant="outline" onClick={() => void loadSample()}>
              加载 print.pdf
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>操作结果</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {lastMs !== null && <Badge variant="secondary">{lastMs.toFixed(1)} ms</Badge>}
          {lastPages !== null && <Badge variant="outline">{lastPages} 页</Badge>}
          {lastSize !== null && <Badge variant="outline">{formatBytes(lastSize)}</Badge>}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!resultBytes}
            onClick={() => resultBytes && downloadBlob(resultBytes, 'pdfblood-ops.pdf')}
          >
            <Download className="size-4" />
            下载
          </Button>
          <Button type="button" size="sm" disabled={!resultBytes} onClick={() => setActiveTab('read')}>
            <Eye className="size-4" />
            在 Read 面板查看
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>旋转 rotate</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            {([90, 180, 270] as const).map((deg) => (
              <Button key={deg} type="button" size="sm" variant={rotateBy === deg ? 'default' : 'outline'} onClick={() => setRotateBy(deg)}>
                {deg}°
              </Button>
            ))}
          </div>
          <Button type="button" disabled={busy || !baseBytes} onClick={() => void doRotate()}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            执行旋转
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>选页 selectPages</CardTitle>
          <CardDescription>保留范围，如 1-2 或 1,3,5</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="keep-range">keep</Label>
            <Input id="keep-range" value={pageKeep} onChange={(e) => setPageKeep(e.target.value)} />
          </div>
          <Button type="button" disabled={busy || !baseBytes} onClick={() => void doSelectPages()}>
            执行选页
          </Button>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>合并 merge</CardTitle>
          <CardDescription>以当前 PDF 为基准，追加示例和/或 HTML 生成的 PDF</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={mergeSample} onChange={(e) => setMergeSample(e.target.checked)} />
            追加 print.pdf 示例
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={mergeHtml} onChange={(e) => setMergeHtml(e.target.checked)} />
            追加 HTML 面板最近生成的 PDF
          </label>
          <Button type="button" disabled={busy || !baseBytes} onClick={() => void doMerge()}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            执行合并
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}