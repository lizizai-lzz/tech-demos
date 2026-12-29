import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FileDropzone } from '@/components/FileDropzone'
import { blocksForSlide, parsePresentationBytes, type SlideParseResult } from '@/lib/slides-document'
import { getSlides } from '@/lib/wasm'
import { cn, readFileAsBytes } from '@/lib/utils'

const SAMPLE_URL = '/samples/sample.pptx'

export function SlidesLab() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SlideParseResult | null>(null)
  const [fileName, setFileName] = useState('sample.pptx')
  const [slideIndex, setSlideIndex] = useState(0)

  const slideCount = result?.bundle.slides?.length ?? 0

  const slideBlocks = useMemo(() => {
    if (!result) return []
    return blocksForSlide(result.bundle, slideIndex)
  }, [result, slideIndex])

  const loadBytes = useCallback(async (bytes: Uint8Array, name: string) => {
    setLoading(true)
    setError(null)
    try {
      const slides = await getSlides()
      const parsed = parsePresentationBytes(slides, bytes)
      setResult(parsed)
      setFileName(name)
      setSlideIndex(0)
    } catch (e) {
      const msg = e instanceof Error ? e.message : '解析失败'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch(SAMPLE_URL)
      .then((r) => r.arrayBuffer())
      .then((buf) => loadBytes(new Uint8Array(buf), 'sample.pptx'))
      .catch(() => setError('无法加载内置示例演示文稿'))
  }, [loadBytes])

  const onUpload = async (file: File) => {
    const bytes = await readFileAsBytes(file)
    await loadBytes(bytes, file.name)
  }

  const html = result?.htmlBySlide[slideIndex] ?? ''

  return (
    <div className="grid gap-4 lg:grid-cols-[220px_1fr_320px]">
      <Card className="lg:row-span-2">
        <CardHeader>
          <CardTitle className="text-base">幻灯片导航</CardTitle>
          <CardDescription>{fileName}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading && <p className="text-sm text-muted-foreground">加载 WASM…</p>}
          {result && (
            <Badge variant="secondary" className="mb-2">
              解析 {result.parseMs.toFixed(1)} ms
            </Badge>
          )}
          <div className="flex flex-col gap-1">
            {Array.from({ length: slideCount }).map((_, i) => (
              <Button
                key={i}
                type="button"
                size="sm"
                variant={slideIndex === i ? 'default' : 'outline'}
                className="justify-start"
                onClick={() => setSlideIndex(i)}
              >
                第 {i + 1} 页
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>HTML 预览</CardTitle>
          <CardDescription>export_presentation_wasm 分块内容</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="doc-preview min-h-48"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">当前页 Block JSON</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64 rounded-md border bg-muted/20 p-2">
            <pre className="text-xs whitespace-pre-wrap break-all">
              {slideBlocks.length
                ? JSON.stringify(slideBlocks, null, 2)
                : '无块或等待解析…'}
            </pre>
          </ScrollArea>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">上传与全集 JSON</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <FileDropzone
            label="拖拽或点击上传 .pptx / .odp 演示文稿"
            accept=".pptx,.odp"
            onFile={onUpload}
            disabled={loading}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <ScrollArea className={cn('h-40 rounded-md border bg-muted/20 p-2')}>
            <pre className="text-xs whitespace-pre-wrap break-all">
              {result ? JSON.stringify(result.bundle, null, 2) : '…'}
            </pre>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}