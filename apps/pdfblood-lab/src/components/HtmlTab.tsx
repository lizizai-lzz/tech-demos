import { useEffect, useRef, useState } from 'react'
import { Download, Eye, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { usePdfLab } from '../context/PdfLabContext'
import { HTML_PRESETS, type HtmlPresetId } from '../lib/html-presets'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { downloadBlob, formatBytes } from '../lib/utils'

export function HtmlTab() {
  const { setLastHtmlPdf, setActiveTab, loadBytes, send, workerBusy: busy } = usePdfLab()
  const [preset, setPreset] = useState<HtmlPresetId>('invoice')
  const [html, setHtml] = useState(HTML_PRESETS.invoice.html)
  const [ms, setMs] = useState<number | null>(null)
  const [size, setSize] = useState<number | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setHtml(HTML_PRESETS[preset].html)
  }, [preset])

  async function compileHtml(source: string) {
    if (!source.includes('<')) {
      toast.message('请先编写含 HTML 标签的内容')
      return
    }
    const res = await send({ type: 'fromHtml', html: source })
    if (!res.ok) {
      toast.error(res.error)
      return
    }
    if (res.kind !== 'fromHtml') return
    const bytes = new Uint8Array(res.pdfBytes)
    setPdfBytes(bytes)
    setLastHtmlPdf(bytes)
    setMs(res.ms)
    setSize(res.sizeBytes)
    setWarnings(res.warnings)
  }

  function scheduleCompile() {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => void compileHtml(html), 400)
  }

  useEffect(() => {
    scheduleCompile()
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html])

  async function inspectInRead() {
    if (!pdfBytes) return
    await loadBytes(pdfBytes, 'from-html.pdf')
    setActiveTab('read')
    toast.success('已送入 Read 面板')
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>HTML → PDF（fromHtml）</CardTitle>
          <CardDescription>无 Chromium，Worker 内真实编译；编辑后自动防抖生成。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(HTML_PRESETS) as HtmlPresetId[]).map((id) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={preset === id ? 'default' : 'outline'}
                onClick={() => setPreset(id)}
              >
                {HTML_PRESETS[id].label}
              </Button>
            ))}
          </div>
          <Textarea value={html} onChange={(e) => setHtml(e.target.value)} spellCheck={false} aria-label="HTML 源码" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={() => void compileHtml(html)}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              立即编译
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>编译结果</CardTitle>
          <CardDescription>毫秒级耗时与文件体积</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {ms !== null && <Badge variant="secondary">{ms.toFixed(1)} ms</Badge>}
            {size !== null && <Badge variant="outline">{formatBytes(size)}</Badge>}
            {busy && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                编译中…
              </span>
            )}
          </div>
          {warnings.length > 0 && (
            <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-900">{warnings.join(' ')}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!pdfBytes}
              onClick={() => pdfBytes && downloadBlob(pdfBytes, 'from-html.pdf')}
            >
              <Download className="size-4" />
              下载 PDF
            </Button>
            <Button type="button" disabled={!pdfBytes || busy} onClick={() => void inspectInRead()}>
              <Eye className="size-4" />
              送入 Read 面板检验
            </Button>
          </div>
          {!pdfBytes && <p className="text-sm text-muted-foreground">编辑 HTML 后将自动生成 PDF。</p>}
        </CardContent>
      </Card>
    </div>
  )
}