import { useCallback, useRef, useState } from 'react'
import { Copy, Download, FileUp, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { usePdfLab } from '../context/PdfLabContext'
import { PagePreview } from './PagePreview'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { cn, formatBytes } from '../lib/utils'
import {
  tablesToCsv,
  tablesToJson,
  tablesToMarkdown,
} from '../lib/tables'

type OutputTab = 'markdown' | 'tables' | 'links' | 'images'
type TableFormat = 'md' | 'csv' | 'json'

export function ReadTab() {
  const {
    workerBusy,
    readResult,
    error,
    loadFile,
    loadSample,
    clearError,
  } = usePdfLab()
  const fileRef = useRef<HTMLInputElement>(null)
  const [outputTab, setOutputTab] = useState<OutputTab>('markdown')
  const [tableFormat, setTableFormat] = useState<TableFormat>('md')
  const [dragOver, setDragOver] = useState(false)

  const onDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files[0]
      if (file) await loadFile(file)
    },
    [loadFile],
  )

  const tableText = readResult
    ? tableFormat === 'md'
      ? tablesToMarkdown(readResult.tables)
      : tableFormat === 'csv'
        ? tablesToCsv(readResult.tables)
        : tablesToJson(readResult.tables)
    : ''

  const linksText =
    readResult?.links?.length ?
      JSON.stringify(readResult.links, null, 2)
    : '未找到链接。'

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('已复制到剪贴板')
    } catch {
      toast.error('复制失败')
    }
  }

  function downloadText(text: string, name: string) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(280px,360px)_1fr]">
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>载入 PDF</CardTitle>
            <CardDescription>启动时自动加载 print.pdf；亦可拖拽或选择本地文件。</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div
              className={cn(
                'rounded-xl border-2 border-dashed p-6 text-center transition-colors',
                dragOver ? 'border-primary bg-primary/5' : 'border-border bg-muted/30',
              )}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              <FileUp className="mx-auto mb-2 size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">将 .pdf 拖放到此处</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled={workerBusy} onClick={() => fileRef.current?.click()}>
                  选择文件
                </Button>
                <Button type="button" size="sm" disabled={workerBusy} onClick={() => loadSample()}>
                  重新加载示例
                </Button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void loadFile(f)
                  e.target.value = ''
                }}
              />
            </div>
            {workerBusy && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                WASM 正在解析…
              </p>
            )}
            {error && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                {error}
                <button type="button" className="ml-2 underline" onClick={clearError}>
                  关闭
                </button>
              </p>
            )}
          </CardContent>
        </Card>

        {readResult && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">指标</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge variant="secondary">{readResult.ms.toFixed(1)} ms</Badge>
              <Badge variant="outline">{readResult.pageCount} 页</Badge>
              <Badge variant="outline">{formatBytes(readResult.sizeBytes)}</Badge>
              <Badge variant="outline">{readResult.name}</Badge>
            </CardContent>
          </Card>
        )}

        <PagePreview bitmap={readResult?.preview ?? null} />
      </div>

      <Card className="min-h-[520px]">
        <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-2">
          <div>
            <CardTitle>提取结果</CardTitle>
            <CardDescription>真实 pdfblood.wasm 输出（非模拟数据）</CardDescription>
          </div>
          <div className="flex flex-wrap gap-1">
            {(
              [
                ['markdown', 'Markdown'],
                ['tables', '表格'],
                ['links', '链接'],
                ['images', '图片'],
              ] as const
            ).map(([id, label]) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={outputTab === id ? 'default' : 'outline'}
                onClick={() => setOutputTab(id)}
              >
                {label}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
          {outputTab === 'tables' && readResult && (
            <div className="flex gap-1">
              {(
                [
                  ['md', 'Markdown'],
                  ['csv', 'CSV'],
                  ['json', 'JSON'],
                ] as const
              ).map(([f, label]) => (
                <Button
                  key={f}
                  type="button"
                  size="sm"
                  variant={tableFormat === f ? 'secondary' : 'ghost'}
                  onClick={() => setTableFormat(f)}
                >
                  {label}
                </Button>
              ))}
              <Button type="button" size="sm" variant="ghost" onClick={() => copyText(tableText)}>
                <Copy className="size-3.5" />
                复制
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  downloadText(tableText, `tables.${tableFormat === 'json' ? 'json' : tableFormat === 'csv' ? 'csv' : 'md'}`)
                }
              >
                <Download className="size-3.5" />
                下载
              </Button>
            </div>
          )}

          {outputTab === 'markdown' && readResult && (
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => copyText(readResult.markdown)}>
                <Copy className="size-3.5" />
                复制 Markdown
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => downloadText(readResult.markdown, 'document.md')}>
                <Download className="size-3.5" />
                下载
              </Button>
            </div>
          )}

          {outputTab === 'images' && readResult && readResult.images.length > 0 && (
            <ImageGallery images={readResult.images} />
          )}

          {outputTab !== 'images' && (
            <pre className="max-h-[min(60vh,560px)] flex-1 overflow-auto rounded-lg border border-border bg-muted/30 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
              {!readResult && '等待 PDF 加载…'}
              {readResult && outputTab === 'markdown' && readResult.markdown}
              {readResult && outputTab === 'tables' && (tableText || '未找到表格。')}
              {readResult && outputTab === 'links' && linksText}
            </pre>
          )}

          {outputTab === 'images' && readResult && readResult.images.length === 0 && (
            <p className="text-sm text-muted-foreground">此文档未提取到内嵌图片。</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ImageGallery({ images }: { images: { format: string; data: ArrayBuffer; page: number; width: number; height: number }[] }) {
  return (
    <div className="grid max-h-[min(60vh,560px)] grid-cols-2 gap-3 overflow-auto md:grid-cols-3">
      {images.map((img, i) => {
        const url = URL.createObjectURL(new Blob([img.data], { type: `image/${img.format}` }))
        return (
          <figure key={i} className="overflow-hidden rounded-lg border border-border bg-background">
            <img src={url} alt={`第 ${img.page} 页图片 ${i + 1}`} className="h-32 w-full object-contain bg-muted/40" onLoad={() => URL.revokeObjectURL(url)} />
            <figcaption className="px-2 py-1 text-[10px] text-muted-foreground">
              p.{img.page} · {img.width}×{img.height} · {img.format}
            </figcaption>
          </figure>
        )
      })}
    </div>
  )
}
