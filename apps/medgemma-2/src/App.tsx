import { useCallback, useMemo, useState } from 'react'
import { Play, RotateCcw, StepForward } from 'lucide-react'
import { DEMO_CASES, type DemoCase } from '@/data/cases'
import { TRACE_MANIFEST, type ModelId, type TraceStep } from '@/data/traces'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SchematicDiagram } from '@/components/SchematicDiagram'
import { CitationPassage } from '@/components/CitationPassage'
import { getGuideline } from '@/lib/citations'
import { resolveToolResult } from '@/lib/trace-runner'

const MODEL_LABELS: Record<ModelId, string> = {
  e4b: 'MedGemma 2 · E4B（预计算）',
  moe26b: 'MedGemma 2 · 26B MoE（预计算）',
}

function findToolCall(steps: TraceStep[], index: number): Extract<TraceStep, { kind: 'tool_call' }> | null {
  for (let i = index; i >= 0; i--) {
    const s = steps[i]
    if (s?.kind === 'tool_call') return s
  }
  return null
}

export default function App() {
  const [caseId, setCaseId] = useState(DEMO_CASES[0]!.id)
  const [modelId, setModelId] = useState<ModelId>('e4b')
  const [stepIndex, setStepIndex] = useState(0)
  const [activeCitation, setActiveCitation] = useState<string | null>(null)

  const demoCase = DEMO_CASES.find((c) => c.id === caseId)!
  const trace = TRACE_MANIFEST[caseId]![modelId]
  const visible = trace.slice(0, stepIndex)

  const switchCase = (id: string) => {
    setCaseId(id)
    setStepIndex(0)
    setActiveCitation(null)
  }

  const switchModel = (id: ModelId) => {
    setModelId(id)
    setStepIndex(0)
    setActiveCitation(null)
  }

  const lastCode = useMemo(() => {
    for (let i = visible.length - 1; i >= 0; i--) {
      const s = visible[i]
      if (s?.kind === 'tool_call' && s.code) return s.code
    }
    return null
  }, [visible])

  const lastQueryOutput = useMemo(() => {
    for (let i = visible.length - 1; i >= 0; i--) {
      const s = visible[i]
      if (s?.kind === 'tool_result') {
        const call = findToolCall(trace, i)
        if (call) return resolveToolResult(call, s)
      }
    }
    return null
  }, [visible, trace])

  const onCitationClick = useCallback((id: string) => {
    setActiveCitation(id)
  }, [])

  const renderAnswer = (step: Extract<TraceStep, { kind: 'answer' }>) => {
    const ids = step.citationIds ?? []
  if (ids.length === 0) return <p className="text-sm leading-relaxed">{step.text}</p>

    return (
      <p className="text-sm leading-relaxed">
        {step.text.split(/(【c\d+】)/g).map((chunk, i) => {
          const m = chunk.match(/【(c\d+)】/)
          if (!m) return <span key={i}>{chunk}</span>
          const cid = m[1]!
          return (
            <button
              key={i}
              type="button"
              className="mx-0.5 inline rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary underline-offset-2 hover:underline"
              onClick={() => onCitationClick(cid)}
            >
              引用 {cid}
            </button>
          )
        })}
      </p>
    )
  }

  const guideline = demoCase.guidelineId ? getGuideline(demoCase.guidelineId) : null

  return (
    <div className="flex min-h-svh flex-col">
      <div className="sticky top-0 z-20 border-b border-amber-300/80 bg-amber-100/95 px-4 py-2 text-center text-sm text-amber-950 shadow-sm">
        <strong>空跑 / 预计算轨迹，未加载权重</strong>
        <span className="mx-2">·</span>
        本页为开发者演示，<strong>不是医疗器械，不能用于诊疗</strong>；全部为合成示意数据。
      </div>

      <header className="border-b bg-card px-4 py-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">MedGemma 2 临床工具台（空跑）</h1>
            <p className="text-sm text-muted-foreground">
              演示 FHIR/SQL 病历检索 · 临床公式沙箱 · 可核对文献引用（无在线推理）
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MODEL_LABELS) as ModelId[]).map((id) => (
              <Button
                key={id}
                size="sm"
                variant={modelId === id ? 'default' : 'outline'}
                onClick={() => switchModel(id)}
              >
                {MODEL_LABELS[id]}
              </Button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-4 p-4 lg:grid-cols-[minmax(240px,280px)_1fr_minmax(260px,320px)]">
        <aside className="space-y-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">合成病例</CardTitle>
              <CardDescription>三条官方工具路径各一例</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {DEMO_CASES.map((c) => (
                <Button
                  key={c.id}
                  variant={caseId === c.id ? 'secondary' : 'outline'}
                  className="h-auto flex-col items-start gap-1 py-2 text-left"
                  onClick={() => switchCase(c.id)}
                >
                  <span className="font-medium">{c.title}</span>
                  <span className="text-xs text-muted-foreground">{c.patientLabel}</span>
                </Button>
              ))}
            </CardContent>
          </Card>

          <CaseSummary demoCase={demoCase} />
        </aside>

        <main className="space-y-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-base">工具调用时间线</CardTitle>
                <CardDescription>
                  思考 → 工具 → 结果 → 回答（预录步骤，查询/公式在本地 fixture 真实执行）
                </CardDescription>
              </div>
              <Badge variant="outline">
                {stepIndex}/{trace.length} 步
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setStepIndex(0)} disabled={stepIndex === 0}>
                  <RotateCcw className="size-3.5" />
                  重置
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStepIndex((n) => Math.max(0, n - 1))}
                  disabled={stepIndex === 0}
                >
                  上一步
                </Button>
                <Button
                  size="sm"
                  onClick={() => setStepIndex((n) => Math.min(trace.length, n + 1))}
                  disabled={stepIndex >= trace.length}
                >
                  <StepForward className="size-3.5" />
                  下一步
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setStepIndex(trace.length)}>
                  <Play className="size-3.5" />
                  播放全部
                </Button>
              </div>

              <ol className="max-h-[min(60vh,520px)] space-y-3 overflow-y-auto pr-1">
                {visible.length === 0 && (
                  <li className="text-sm text-muted-foreground">点击「下一步」或「播放全部」开始回放预计算轨迹。</li>
                )}
                {visible.map((step, idx) => (
                  <li key={idx} className="rounded-lg border bg-background/80 p-3 text-sm">
                    {step.kind === 'thought' && (
                      <>
                        <Badge className="mb-1" variant="outline">
                          思考
                        </Badge>
                        <p className="text-muted-foreground">{step.text}</p>
                      </>
                    )}
                    {step.kind === 'tool_call' && (
                      <>
                        <Badge className="mb-1">{step.label}</Badge>
                        <pre className="mt-1 overflow-x-auto rounded bg-muted/60 p-2 text-xs">
                          {JSON.stringify(step.args, null, 2)}
                        </pre>
                      </>
                    )}
                    {step.kind === 'tool_result' && (
                      <>
                        <Badge className="mb-1" variant="secondary">
                          工具结果（fixture 执行）
                        </Badge>
                        <pre className="mt-1 max-h-40 overflow-auto rounded bg-muted/40 p-2 text-xs">
                          {(() => {
                            const call = findToolCall(trace, idx)
                            return call ? resolveToolResult(call, step) : '—'
                          })()}
                        </pre>
                      </>
                    )}
                    {step.kind === 'answer' && (
                      <>
                        <Badge className="mb-1" variant="default">
                          最终回答（预计算文案）
                        </Badge>
                        {renderAnswer(step)}
                      </>
                    )}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </main>

        <aside className="space-y-3">
          {demoCase.path === 'ehr' && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">模拟 EHR 输出</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="max-h-48 overflow-auto rounded bg-muted/50 p-2 text-xs">
                  {lastQueryOutput ?? '推进时间线以查看查询结果…'}
                </pre>
              </CardContent>
            </Card>
          )}

          {demoCase.path === 'calc' && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">公式沙箱</CardTitle>
                <CardDescription>预置 CKD-EPI · 确定性数值</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <pre className="max-h-36 overflow-auto rounded bg-slate-950 p-2 text-xs text-slate-100">
                  {lastCode ?? '# 推进至「临床沙箱」步骤查看示意 Python'}
                </pre>
                <pre className="rounded bg-muted/50 p-2 text-xs">
                  {lastQueryOutput ?? '等待沙箱执行结果…'}
                </pre>
              </CardContent>
            </Card>
          )}

          {demoCase.path === 'citation' && guideline && (
            <Card id="guideline-panel">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">摘录与引用</CardTitle>
                <CardDescription>{guideline.title}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <CitationPassage doc={guideline} activeId={activeCitation} />
                <p className="text-xs text-muted-foreground">
                  点击回答中的「引用 c*」可滚动并高亮对应段落。
                </p>
              </CardContent>
            </Card>
          )}
        </aside>
      </div>

      <footer className="border-t px-4 py-2 text-center text-xs text-muted-foreground">
        灵感：MedGemma 2 工具编排工作流 · 本仓库不下载权重、不调用 Ollama/HF/Vertex
      </footer>
    </div>
  )
}

function CaseSummary({ demoCase }: { demoCase: DemoCase }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{demoCase.patientLabel}</CardTitle>
        <CardDescription>合成数据 · 仅供演示</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>
          <span className="text-muted-foreground">主诉：</span>
          {demoCase.chiefComplaint}
        </p>
        <SchematicDiagram kind={demoCase.schematic} />
      </CardContent>
    </Card>
  )
}