import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast, Toaster } from "sonner"
import {
  HyperframesStage,
  type HyperframesStageHandle,
  type StageAspect,
} from "@/components/HyperframesStage"
import { LintPanel } from "@/components/LintPanel"
import { ParamPanel } from "@/components/ParamPanel"
import { TransportBar } from "@/components/TransportBar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { copyRenderCommand, downloadIndexHtml, RENDER_CLI_COMMAND } from "@/lib/export"
import type { TemplateParams } from "@/lib/template-types"
import {
  buildTemplateHtml,
  getTemplateById,
  TEMPLATES,
} from "@/lib/templates"
import { useDebouncedLint } from "@/hooks/use-debounced-lint"
import { Copy, Download, Sparkles } from "lucide-react"

const INITIAL_TEMPLATE_ID = TEMPLATES[0]!.id

export default function App() {
  const stageRef = useRef<HyperframesStageHandle>(null)
  const stageContainerRef = useRef<HTMLDivElement>(null)
  const wasPlayingRef = useRef(false)

  const [templateId, setTemplateId] = useState(INITIAL_TEMPLATE_ID)
  const [params, setParams] = useState<TemplateParams>(() =>
    structuredClone(getTemplateById(INITIAL_TEMPLATE_ID)!.defaultParams),
  )
  const [syncFromTemplate, setSyncFromTemplate] = useState(true)
  const [html, setHtml] = useState(() =>
    buildTemplateHtml(INITIAL_TEMPLATE_ID, getTemplateById(INITIAL_TEMPLATE_ID)!.defaultParams),
  )

  const template = getTemplateById(templateId)!
  const aspect: StageAspect =
    template.aspect === "9:16" ? "9:16" : "16:9"
  const [stageAspect, setStageAspect] = useState<StageAspect>(aspect)

  const [loop, setLoop] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [paused, setPaused] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(template.duration)
  const [scrubbing, setScrubbing] = useState(false)
  const [colorGrading, setColorGrading] = useState({
    brightness: 0,
    contrast: 0,
    saturation: 0,
  })

  const { result, gate, pending } = useDebouncedLint(html)

  useEffect(() => {
    if (!syncFromTemplate) return
    setHtml(buildTemplateHtml(templateId, params))
  }, [templateId, params, syncFromTemplate])

  useEffect(() => {
    setStageAspect(template.aspect === "9:16" ? "9:16" : "16:9")
  }, [templateId, template.aspect])

  const handleTemplateChange = useCallback((id: string) => {
    const def = getTemplateById(id)
    if (!def) return
    setTemplateId(id)
    setParams(structuredClone(def.defaultParams))
    setSyncFromTemplate(true)
    setCurrentTime(0)
    setDuration(def.duration)
  }, [])

  const handleParamsChange = useCallback((patch: Partial<TemplateParams>) => {
    setParams((prev) => ({ ...prev, ...patch }))
    setSyncFromTemplate(true)
  }, [])

  const handleHtmlChange = useCallback((value: string) => {
    setHtml(value)
    setSyncFromTemplate(false)
  }, [])

  const resetTemplate = useCallback(() => {
    const def = getTemplateById(templateId)!
    setParams(structuredClone(def.defaultParams))
    setSyncFromTemplate(true)
    setColorGrading({ brightness: 0, contrast: 0, saturation: 0 })
    toast.success("已重置为模板默认值")
  }, [templateId])

  const togglePlay = useCallback(() => {
    const stage = stageRef.current
    if (!stage || gate.blocked) return
    const player = stage.getPlayer()
    if (!player) return
    if (player.paused) stage.play()
    else stage.pause()
  }, [gate.blocked])

  const seekFraction = useCallback(
    (fraction: number) => {
      const stage = stageRef.current
      if (!stage || duration <= 0) return
      stage.seek(duration * fraction, !wasPlayingRef.current ? false : true)
      setCurrentTime(duration * fraction)
    },
    [duration],
  )

  const onScrubStart = useCallback(() => {
    wasPlayingRef.current = !paused
    setScrubbing(true)
  }, [paused])

  const onScrubEnd = useCallback(() => {
    setScrubbing(false)
  }, [])

  const handleFullscreen = useCallback(() => {
    stageContainerRef.current?.requestFullscreen?.()
  }, [])

  const handleDownload = useCallback(() => {
    downloadIndexHtml(html)
    toast.success("已下载 index.html")
  }, [html])

  const handleCopyCmd = useCallback(async () => {
    const ok = await copyRenderCommand()
    toast[ok ? "success" : "error"](
      ok ? "已复制本地渲染命令" : "复制失败，请手动复制",
    )
  }, [])

  const headerHint = useMemo(() => {
    if (syncFromTemplate) return "参数与模板同步中"
    return "代码已手动编辑，参数改动不会自动覆盖源码"
  }, [syncFromTemplate])

  return (
    <div className="bg-background text-foreground min-h-svh">
      <Toaster richColors position="top-center" />
      <header className="border-b">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-semibold">
              <Sparkles className="size-5 text-sky-400" />
              HyperFrames Studio
            </h1>
            <p className="text-muted-foreground text-sm">
              HTML 视频编排 · 实时预览 · 浏览器端校验
            </p>
          </div>
          <a
            className="text-muted-foreground hover:text-foreground text-sm"
            href="https://github.com/heygen-com/hyperframes"
            target="_blank"
            rel="noreferrer"
          >
            heygen-com/hyperframes
          </a>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-4 p-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">模板库</CardTitle>
              <CardDescription>三套离线中文 HyperFrames 合成</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {TEMPLATES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTemplateChange(item.id)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    item.id === templateId
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{item.name}</span>
                    <Badge variant="outline">{item.aspect}</Badge>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                    {item.description}
                  </p>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <ParamPanel
                params={params}
                colorGrading={colorGrading}
                onParamsChange={handleParamsChange}
                onColorGradingChange={(patch) =>
                  setColorGrading((prev) => ({ ...prev, ...patch }))
                }
                onResetTemplate={resetTemplate}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">导出</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button type="button" onClick={handleDownload}>
                <Download className="size-4" />
                下载 index.html
              </Button>
              <Button type="button" variant="secondary" onClick={handleCopyCmd}>
                <Copy className="size-4" />
                复制本地渲染命令
              </Button>
              <p className="text-muted-foreground text-xs">{RENDER_CLI_COMMAND}</p>
            </CardContent>
          </Card>
        </aside>

        <section className="flex min-h-[70vh] min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{headerHint}</Badge>
            <Badge variant={gate.blocked ? "destructive" : "default"}>
              {gate.label}
            </Badge>
          </div>

          <div ref={stageContainerRef} className="preview-stage space-y-3 p-3">
            <HyperframesStage
              ref={stageRef}
              html={html}
              aspect={stageAspect}
              blocked={gate.blocked}
              loop={loop}
              playbackRate={playbackRate}
              colorGrading={colorGrading}
              onReady={(d) => setDuration(d || template.duration)}
              onTimeUpdate={setCurrentTime}
              onPausedChange={setPaused}
            />
            <TransportBar
              paused={paused}
              currentTime={currentTime}
              duration={duration}
              playbackRate={playbackRate}
              loop={loop}
              aspect={stageAspect}
              scrubbing={scrubbing}
              onPlayPause={togglePlay}
              onSeekFraction={seekFraction}
              onScrubStart={onScrubStart}
              onScrubEnd={onScrubEnd}
              onSpeedChange={setPlaybackRate}
              onLoopChange={setLoop}
              onAspectChange={setStageAspect}
              onFullscreen={handleFullscreen}
            />
          </div>

          <Tabs defaultValue="code" className="min-h-[320px] flex-1">
            <TabsList>
              <TabsTrigger value="code">HTML 源码</TabsTrigger>
              <TabsTrigger value="lint">体检结果</TabsTrigger>
            </TabsList>
            <TabsContent value="code" className="min-h-[280px]">
              <Textarea
                className="min-h-[280px] font-mono text-xs leading-relaxed"
                value={html}
                onChange={(e) => handleHtmlChange(e.target.value)}
                spellCheck={false}
              />
            </TabsContent>
            <TabsContent value="lint" className="min-h-[280px]">
              <ScrollArea className="h-[280px]">
                <LintPanel result={result} gate={gate} pending={pending} />
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </section>
      </main>
    </div>
  )
}