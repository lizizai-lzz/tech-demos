import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { FileDropzone } from '@/components/FileDropzone'
import {
  listEditableParagraphs,
  parseWordBytes,
  exportHtmlFromModel,
  serializeWordDocx,
  setParagraphText,
  verifyParagraphText,
  type DocParagraphNode,
  type WordParseResult,
} from '@/lib/word-document'
import { getPages } from '@/lib/wasm'
import { downloadBlob, readFileAsBytes } from '@/lib/utils'

const SAMPLE_URL = '/samples/sample.docx'

export function WordLab() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<WordParseResult | null>(null)
  const [fileName, setFileName] = useState('sample.docx')
  const [editIndex, setEditIndex] = useState(0)
  const [draft, setDraft] = useState('')
  const [verifyNote, setVerifyNote] = useState<string | null>(null)

  const paragraphs = useMemo(
    () => (result ? listEditableParagraphs(result.model) : []),
    [result],
  )

  const loadBytes = useCallback(async (bytes: Uint8Array, name: string) => {
    setLoading(true)
    setError(null)
    setVerifyNote(null)
    try {
      const pages = await getPages()
      const parsed = parseWordBytes(pages, bytes)
      setResult(parsed)
      setFileName(name)
      const paras = listEditableParagraphs(parsed.model)
      const last = paras[paras.length - 1]
      setEditIndex(Math.max(0, paras.length - 1))
      setDraft(last?.children?.find((c) => c.type === 'text')?.text ?? '')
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
      .then((buf) => loadBytes(new Uint8Array(buf), 'sample.docx'))
      .catch(() => setError('无法加载内置示例文档'))
  }, [loadBytes])

  useEffect(() => {
    const node = paragraphs[editIndex]
    const text = node?.children?.find((c) => c.type === 'text')?.text ?? ''
    setDraft(text)
  }, [editIndex, paragraphs])

  const onUpload = async (file: File) => {
    const bytes = await readFileAsBytes(file)
    await loadBytes(bytes, file.name)
  }

  const applyEdit = async () => {
    if (!result) return
    const node = paragraphs[editIndex] as DocParagraphNode | undefined
    if (!node) return
    setParagraphText(node, draft)
    const pages = await getPages()
    const assets = (result.bundle.assets as Record<string, unknown> | undefined) ?? {}
    const { blocks, html } = exportHtmlFromModel(pages, result.model, assets)
    setResult({
      ...result,
      html,
      bundle: { ...result.bundle, blocks },
    })
    toast.success('已写入文档模型')
  }

  const exportDocx = async () => {
    if (!result) return
    try {
      const pages = await getPages()
      const bytes = serializeWordDocx(pages, result.model, result.packageRef)
      downloadBlob(
        bytes,
        fileName.replace(/\.(docx|odt)$/i, '') + '-edited.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      )
      const needle = draft.trim().slice(0, Math.min(6, draft.length))
      const ok = needle ? verifyParagraphText(pages, bytes, needle) : true
      setVerifyNote(ok ? '重新解析：编辑内容已保留' : '重新解析：未匹配到当前编辑文本')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '导出失败')
    }
  }

  const reparseAfterExport = async () => {
    if (!result) return
    const pages = await getPages()
    const bytes = serializeWordDocx(pages, result.model, result.packageRef)
    await loadBytes(bytes, fileName)
    setVerifyNote('已用序列化结果重新解析')
  }

  const blockCount = (result?.bundle.blocks as unknown[] | undefined)?.length ?? 0
  const commentCount = (result?.bundle.comments as unknown[] | undefined)?.length ?? 0

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Word 解析与双向编辑</CardTitle>
            <CardDescription>
              @extend-ai/pages — 拖拽 .docx / .odt，本地 WASM 解析与回写
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {result && (
              <Badge variant="secondary">解析 {result.parseMs.toFixed(1)} ms</Badge>
            )}
            <Badge variant="outline">{fileName}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <FileDropzone
            label="拖拽或点击上传 Word / OpenDocument 文本文档"
            accept=".docx,.odt"
            onFile={onUpload}
            disabled={loading}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          {verifyNote && <p className="text-sm text-muted-foreground">{verifyNote}</p>}
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span>块数量：{blockCount}</span>
            <span>批注：{commentCount}</span>
            {result &&
              Object.entries(result.blockStats).map(([k, v]) => (
                <span key={k}>
                  {k}: {v}
                </span>
              ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">HTML 预览</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">加载 WASM…</p>
          ) : (
            <div
              className="doc-preview max-h-80 overflow-auto"
              dangerouslySetInnerHTML={{ __html: result?.html ?? '' }}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Agent Block JSON</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-80 rounded-md border bg-muted/20 p-2">
            <pre className="text-xs leading-relaxed whitespace-pre-wrap break-all">
              {result
                ? JSON.stringify(result.bundle.blocks, null, 2)
                : '等待解析…'}
            </pre>
          </ScrollArea>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">段落行内编辑</CardTitle>
          <CardDescription>修改段落后的 `build_doc_model_from_bytes` 模型并序列化</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label>选择段落</Label>
              <select
                className="flex h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={editIndex}
                onChange={(e) => setEditIndex(Number(e.target.value))}
                disabled={!paragraphs.length}
              >
                {paragraphs.map((p, i) => (
                  <option key={p.blockId ?? i} value={i}>
                    {p.children?.find((c) => c.type === 'text')?.text?.slice(0, 48) ?? `段落 ${i + 1}`}
                  </option>
                ))}
              </select>
            </div>
            <Button type="button" variant="secondary" onClick={applyEdit} disabled={!result}>
              应用到模型
            </Button>
            <Button type="button" onClick={exportDocx} disabled={!result}>
              <Download className="size-4" />
              下载 DOCX
            </Button>
            <Button type="button" variant="outline" onClick={reparseAfterExport} disabled={!result}>
              <RefreshCw className="size-4" />
              重新解析
            </Button>
          </div>
          <div className="space-y-2">
            <Label htmlFor="para-draft">段落文本</Label>
            <Textarea
              id="para-draft"
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={!paragraphs.length}
            />
          </div>
          {result?.bundle.comments ? (
            <div className="rounded-md border bg-muted/30 p-3 text-xs">
              <p className="mb-1 font-medium">批注</p>
              <pre className="whitespace-pre-wrap">
                {JSON.stringify(result.bundle.comments, null, 2)}
              </pre>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}