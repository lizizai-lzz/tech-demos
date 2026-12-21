import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Circle,
  Copy,
  Download,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  PDD_KIT_CI_SNIPPET,
  type CheckoutImpl,
  type CheckoutIntent,
  type CounterexampleResult,
  type RateLimitImpl,
  type RateLimitIntent,
  type ScenarioId,
  type TransferImpl,
  type TransferIntent,
  buildTrustMatrix,
  defaultBuggyCheckoutImpl,
  defaultBuggyRateLimitImpl,
  defaultBuggyTransferImpl,
  defaultCheckoutIntent,
  defaultRateLimitIntent,
  defaultTransferIntent,
  fixCheckoutImpl,
  fixRateLimitImpl,
  fixTransferImpl,
  generateMarkdownReport,
  runAdversarialAudit,
  runCheckoutUnitTests,
  runRateLimitUnitTests,
  runTransferUnitTests,
  verifyCheckout,
  verifyRateLimit,
  verifyTransfer,
  weakCheckoutIntent,
  weakRateLimitIntent,
  weakTransferIntent,
} from '@/lib/pdd-solver'
import { SCENARIOS, scenarioById } from '@/lib/scenarios'
import { cn } from '@/lib/utils'

const STEPS = [
  { id: 'intent', title: '意图澄清', icon: Sparkles },
  { id: 'prove', title: '证明 vs 单测', icon: ShieldCheck },
  { id: 'audit', title: '对抗审查', icon: Wrench },
  { id: 'report', title: 'PDD 报告', icon: CheckCircle2 },
] as const

type StepId = (typeof STEPS)[number]['id']

function trustBadgeClass(label: string) {
  switch (label) {
    case 'Proven':
      return 'bg-emerald-600 text-white'
    case 'Tested':
      return 'bg-sky-600 text-white'
    case 'Trusted':
      return 'bg-amber-600 text-white'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

function buildSpecPreview(
  scenario: ScenarioId,
  checkoutIntent: CheckoutIntent,
  transferIntent: TransferIntent,
  rateIntent: RateLimitIntent,
): string {
  if (scenario === 'checkout') {
    return `// Post: freeShipping(subtotal, coupon)
effective = ${checkoutIntent.couponBeforeThreshold ? 'subtotal - coupon' : 'subtotal'}
free ⟺ effective ${checkoutIntent.exactly50Free ? '>=' : '>'} 5000 /* cents */`
  }
  if (scenario === 'transfer') {
    return `// Post: transfer(A, B, amount)
${transferIntent.rejectNegativeTransferAmount ? 'require amount >= 0' : '// amount 符号未约束'}
${transferIntent.conservation ? 'ensure balance(A)+balance(B) unchanged' : ''}
ensure balance(A) >= 0 && balance(B) >= 0`
  }
  return `// Rate limit: window=1000ms, max=${rateIntent.maxPerWindow}
admit ⟺ countInWindow ${rateIntent.inclusiveLimit ? '<' : '<='} ${rateIntent.maxPerWindow}
${rateIntent.resetAtWindowBoundary ? 'onWindowRoll: counter := 0' : ''}`
}

function implCodeSnippet(
  scenario: ScenarioId,
  checkoutImpl: CheckoutImpl,
  transferImpl: TransferImpl,
  rateImpl: RateLimitImpl,
): string {
  if (scenario === 'checkout') {
    return `function hasFreeShipping(subtotal, coupon) {
  const effective = ${checkoutImpl.couponBeforeThreshold ? 'subtotal - coupon' : 'subtotal'}
  return effective ${checkoutImpl.useStrictGreaterThan ? '>' : '>='} 5000
}`
  }
  if (scenario === 'transfer') {
    return `function transfer(A, B, amount) {
  validateNegative: ${transferImpl.rejectNegativeAmount}
  enforceConservation: ${transferImpl.enforceConservation}
  clampPartial: ${transferImpl.clampSourceToZero}
  // ... body
}`
  }
  return `function allow(countInWindow) {
  return countInWindow ${rateImpl.useInclusiveCeilingBug ? '<=' : '<'} ${rateImpl.maxRequests}
}
resetOnWindowRoll: ${rateImpl.resetOnWindowRoll}`
}

export function StudioApp() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('checkout')
  const [step, setStep] = useState<StepId>('intent')
  const [auditDismissed, setAuditDismissed] = useState<string[]>([])

  const [checkoutIntent, setCheckoutIntent] = useState(defaultCheckoutIntent)
  const [transferIntent, setTransferIntent] = useState(defaultTransferIntent)
  const [rateIntent, setRateIntent] = useState(defaultRateLimitIntent)

  const [checkoutImpl, setCheckoutImpl] = useState(defaultBuggyCheckoutImpl)
  const [transferImpl, setTransferImpl] = useState(defaultBuggyTransferImpl)
  const [rateImpl, setRateImpl] = useState(defaultBuggyRateLimitImpl)

  const [lastCe, setLastCe] = useState<CounterexampleResult | null>(null)

  const meta = scenarioById(scenarioId)

  const unitTests = useMemo(() => {
    if (scenarioId === 'checkout') return runCheckoutUnitTests(checkoutImpl)
    if (scenarioId === 'transfer') return runTransferUnitTests(transferImpl)
    return runRateLimitUnitTests(rateImpl)
  }, [scenarioId, checkoutImpl, transferImpl, rateImpl])

  const verify = useMemo(() => {
    if (scenarioId === 'checkout') return verifyCheckout(checkoutImpl, checkoutIntent)
    if (scenarioId === 'transfer') return verifyTransfer(transferImpl, transferIntent)
    return verifyRateLimit(rateImpl, rateIntent)
  }, [scenarioId, checkoutImpl, checkoutIntent, transferImpl, transferIntent, rateImpl, rateIntent])

  const matrix = useMemo(
    () => buildTrustMatrix(scenarioId, verify, unitTests),
    [scenarioId, verify, unitTests],
  )

  const reportMd = useMemo(
    () =>
      generateMarkdownReport({
        scenario: scenarioId,
        scenarioTitle: meta.title,
        verify,
        unitTests,
        matrix,
      }),
    [scenarioId, meta.title, verify, unitTests, matrix],
  )

  const auditFindings = useMemo(() => {
    const intentForAudit =
      scenarioId === 'checkout'
        ? weakCheckoutIntent()
        : scenarioId === 'transfer'
          ? weakTransferIntent()
          : weakRateLimitIntent()
    const base = runAdversarialAudit(scenarioId, intentForAudit)
    return base.filter((f) => !auditDismissed.includes(f.id))
  }, [scenarioId, auditDismissed])

  const specPreview = buildSpecPreview(
    scenarioId,
    checkoutIntent,
    transferIntent,
    rateIntent,
  )
  const codePreview = implCodeSnippet(scenarioId, checkoutImpl, transferImpl, rateImpl)

  function resetScenarioDefaults(id: ScenarioId) {
    setScenarioId(id)
    setStep('intent')
    setAuditDismissed([])
    setLastCe(null)
    if (id === 'checkout') {
      setCheckoutIntent(defaultCheckoutIntent())
      setCheckoutImpl(defaultBuggyCheckoutImpl())
    } else if (id === 'transfer') {
      setTransferIntent(defaultTransferIntent())
      setTransferImpl(defaultBuggyTransferImpl())
    } else {
      setRateIntent(defaultRateLimitIntent())
      setRateImpl(defaultBuggyRateLimitImpl())
    }
  }

  function applyFix() {
    if (scenarioId === 'checkout') {
      setCheckoutImpl((prev) => fixCheckoutImpl(prev, lastCe ?? undefined))
    } else if (scenarioId === 'transfer') {
      setTransferImpl(fixTransferImpl(transferImpl))
    } else {
      setRateImpl(fixRateLimitImpl(rateImpl))
    }
    setLastCe(null)
    toast.success('已按反例收紧实现，请查看形式化证明结果')
  }

  function tightenFromAudit(patch: Record<string, unknown>) {
    if (scenarioId === 'checkout') {
      setCheckoutIntent((i) => ({ ...i, ...patch }) as CheckoutIntent)
    } else if (scenarioId === 'transfer') {
      setTransferIntent((i) => ({ ...i, ...patch }) as TransferIntent)
    } else {
      setRateIntent((i) => ({ ...i, ...patch }) as RateLimitIntent)
    }
    toast.message('规约已收紧，建议返回「证明」步重新验证')
  }

  async function copyText(text: string, label: string) {
    await navigator.clipboard.writeText(text)
    toast.success(`已复制${label}`)
  }

  function downloadReport() {
    const blob = new Blob([reportMd], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pdd-report-${scenarioId}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    if (verify.status === 'COUNTEREXAMPLE') {
      setLastCe(verify)
    }
  }, [verify])

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              PDD Kit Studio
            </p>
            <h1 className="text-2xl font-semibold tracking-tight">Proof-Driven Development 工作台</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              纯浏览器 TypeScript 形式化求解器 · 单测全绿仍可被抓出数学反例
            </p>
          </div>
          <Tabs
            value={scenarioId}
            onValueChange={(v) => resetScenarioDefaults(v as ScenarioId)}
          >
            <TabsList>
              {SCENARIOS.map((s) => (
                <TabsTrigger key={s.id} value={s.id} className="text-xs sm:text-sm">
                  {s.title}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[220px_1fr]">
        <nav className="space-y-2">
          {STEPS.map((s, idx) => {
            const Icon = s.icon
            const active = step === s.id
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                  active ? 'border-primary bg-primary/5' : 'hover:bg-muted/60',
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="flex-1 font-medium">
                  {idx + 1}. {s.title}
                </span>
                {active ? (
                  <CheckCircle2 className="size-4 text-primary" />
                ) : (
                  <Circle className="size-4 text-muted-foreground/40" />
                )}
              </button>
            )
          })}
        </nav>

        <main className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{meta.title}</CardTitle>
              <CardDescription>{meta.summary}</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{meta.businessNeed}</CardContent>
          </Card>

          {step === 'intent' && (
            <IntentStep
              meta={meta}
              scenarioId={scenarioId}
              checkoutIntent={checkoutIntent}
              transferIntent={transferIntent}
              rateIntent={rateIntent}
              setCheckoutIntent={setCheckoutIntent}
              setTransferIntent={setTransferIntent}
              setRateIntent={setRateIntent}
              specPreview={specPreview}
              onNext={() => setStep('prove')}
            />
          )}

          {step === 'prove' && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">实现开关（可故意留漏洞）</CardTitle>
                  <CardDescription>单测只覆盖快乐路径；形式化证明扫描全边界</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {scenarioId === 'checkout' && (
                    <>
                      <ToggleRow
                        label="使用 `>` 而非 `>=`"
                        checked={checkoutImpl.useStrictGreaterThan}
                        onCheckedChange={(c) =>
                          setCheckoutImpl((p) => ({ ...p, useStrictGreaterThan: c }))
                        }
                      />
                      <ToggleRow
                        label="先扣优惠券再判断门槛"
                        checked={checkoutImpl.couponBeforeThreshold}
                        onCheckedChange={(c) =>
                          setCheckoutImpl((p) => ({ ...p, couponBeforeThreshold: c }))
                        }
                      />
                    </>
                  )}
                  {scenarioId === 'transfer' && (
                    <>
                      <ToggleRow
                        label="拒绝负金额"
                        checked={transferImpl.rejectNegativeAmount}
                        onCheckedChange={(c) =>
                          setTransferImpl((p) => ({ ...p, rejectNegativeAmount: c }))
                        }
                      />
                      <ToggleRow
                        label="守恒校验"
                        checked={transferImpl.enforceConservation}
                        onCheckedChange={(c) =>
                          setTransferImpl((p) => ({ ...p, enforceConservation: c }))
                        }
                      />
                      <ToggleRow
                        label="余额不足时静默截断"
                        checked={transferImpl.clampSourceToZero}
                        onCheckedChange={(c) =>
                          setTransferImpl((p) => ({ ...p, clampSourceToZero: c }))
                        }
                      />
                    </>
                  )}
                  {scenarioId === 'ratelimit' && (
                    <>
                      <ToggleRow
                        label="使用 `<= max`（off-by-one）"
                        checked={rateImpl.useInclusiveCeilingBug}
                        onCheckedChange={(c) =>
                          setRateImpl((p) => ({ ...p, useInclusiveCeilingBug: c }))
                        }
                      />
                      <ToggleRow
                        label="窗口滚动时重置"
                        checked={rateImpl.resetOnWindowRoll}
                        onCheckedChange={(c) =>
                          setRateImpl((p) => ({ ...p, resetOnWindowRoll: c }))
                        }
                      />
                    </>
                  )}
                  <Separator />
                  <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs leading-relaxed">
                    {codePreview}
                  </pre>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <CompareCard
                  title="常规单元测试"
                  tone="test"
                  tests={unitTests}
                  footer={
                    unitTests.every((t) => t.pass)
                      ? '全部 PASS — 无法覆盖边界反例'
                      : '存在失败用例'
                  }
                />
                <CompareCard
                  title="形式化证明"
                  tone={verify.status === 'PROVEN' ? 'proven' : 'fail'}
                  verify={verify}
                  onFix={verify.status === 'COUNTEREXAMPLE' ? applyFix : undefined}
                />
              </div>
            </div>
          )}

          {step === 'audit' && (
            <div className="space-y-4">
              <Alert>
                <AlertTitle>双独立对抗审查（确定性规则引擎）</AlertTitle>
                <AlertDescription>
                  对<strong>未收紧的弱规约</strong>发起边界变异：展示「代码可过旧证明，但业务仍错误」类盲区。
                </AlertDescription>
              </Alert>
              {auditFindings.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-sm text-muted-foreground">
                    当前演示规约已覆盖已知攻击面。
                  </CardContent>
                </Card>
              ) : (
                auditFindings.map((f) => (
                  <Card key={f.id}>
                    <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant={f.severity === 'high' ? 'destructive' : 'secondary'}>
                            {f.severity}
                          </Badge>
                          <CardTitle className="text-base">{f.title}</CardTitle>
                        </div>
                        <CardDescription className="mt-2">{f.description}</CardDescription>
                      </div>
                      <Button size="sm" onClick={() => tightenFromAudit(f.suggestedIntentPatch)}>
                        收紧规约
                      </Button>
                    </CardHeader>
                  </Card>
                ))
              )}
              <Button variant="outline" onClick={() => setStep('prove')}>
                返回证明步重跑
              </Button>
            </div>
          )}

          {step === 'report' && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">可信度矩阵</CardTitle>
                  <CardDescription>对标 PDD Kit plans/ 四标签</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>属性</TableHead>
                        <TableHead>标签</TableHead>
                        <TableHead>说明</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {matrix.map((row) => (
                        <TableRow key={row.property}>
                          <TableCell className="font-medium">{row.property}</TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'inline-flex rounded px-2 py-0.5 text-xs font-medium',
                                trustBadgeClass(row.label),
                              )}
                            >
                              {row.label}
                            </span>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{row.note}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base">Markdown 报告</CardTitle>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => copyText(reportMd, '报告')}>
                      <Copy className="size-4" />
                      复制
                    </Button>
                    <Button size="sm" variant="outline" onClick={downloadReport}>
                      <Download className="size-4" />
                      下载
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Textarea readOnly className="min-h-[200px] font-mono text-xs" value={reportMd} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle className="text-base">pdd-kit CLI / CI 门禁</CardTitle>
                    <CardDescription>复制到仓库即可对标真实 PDD Kit 工作流</CardDescription>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyText(PDD_KIT_CI_SNIPPET, 'CI 片段')}
                  >
                    <Copy className="size-4" />
                    复制
                  </Button>
                </CardHeader>
                <CardContent>
                  <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">{PDD_KIT_CI_SNIPPET}</pre>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

function ToggleRow({
  label,
  checked,
  onCheckedChange,
}: {
  label: string
  checked: boolean
  onCheckedChange: (c: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <Label className="text-sm">{label}</Label>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

function IntentStep({
  meta,
  scenarioId,
  checkoutIntent,
  transferIntent,
  rateIntent,
  setCheckoutIntent,
  setTransferIntent,
  setRateIntent,
  specPreview,
  onNext,
}: {
  meta: (typeof SCENARIOS)[0]
  scenarioId: ScenarioId
  checkoutIntent: CheckoutIntent
  transferIntent: TransferIntent
  rateIntent: RateLimitIntent
  setCheckoutIntent: (v: CheckoutIntent) => void
  setTransferIntent: (v: TransferIntent) => void
  setRateIntent: (v: RateLimitIntent) => void
  specPreview: string
  onNext: () => void
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">边界澄清</CardTitle>
          <CardDescription>回答将即时反映在右侧形式化 Spec 预览</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {meta.intentQuestions.map((q) => {
            const key = q.key
            if (scenarioId === 'checkout') {
              const v = checkoutIntent[key as keyof CheckoutIntent] as boolean
              return (
                <div key={key} className="space-y-1">
                  <ToggleRow
                    label={q.label}
                    checked={v}
                    onCheckedChange={(c) =>
                      setCheckoutIntent({ ...checkoutIntent, [key]: c })
                    }
                  />
                  <p className="text-xs text-muted-foreground">{q.description}</p>
                </div>
              )
            }
            if (scenarioId === 'transfer') {
              const v = transferIntent[key as keyof TransferIntent] as boolean
              return (
                <div key={key} className="space-y-1">
                  <ToggleRow
                    label={q.label}
                    checked={v}
                    onCheckedChange={(c) =>
                      setTransferIntent({ ...transferIntent, [key]: c })
                    }
                  />
                  <p className="text-xs text-muted-foreground">{q.description}</p>
                </div>
              )
            }
            const v = rateIntent[key as keyof RateLimitIntent] as boolean
            return (
              <div key={key} className="space-y-1">
                <ToggleRow
                  label={q.label}
                  checked={v}
                  onCheckedChange={(c) => setRateIntent({ ...rateIntent, [key]: c })}
                />
                <p className="text-xs text-muted-foreground">{q.description}</p>
              </div>
            )
          })}
          <Button className="w-full" onClick={onNext}>
            进入证明对比
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">形式化 Spec 预览</CardTitle>
          <CardDescription>Post / Invariant 草案（LemmaScript 风格伪代码）</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-md bg-muted p-4 text-xs leading-relaxed">{specPreview}</pre>
        </CardContent>
      </Card>
    </div>
  )
}

function CompareCard({
  title,
  tone,
  tests,
  verify,
  footer,
  onFix,
}: {
  title: string
  tone: 'test' | 'proven' | 'fail'
  tests?: ReturnType<typeof runCheckoutUnitTests>
  verify?: ReturnType<typeof verifyCheckout>
  footer?: string
  onFix?: () => void
}) {
  return (
    <Card
      className={cn(
        tone === 'fail' && 'border-destructive/50',
        tone === 'proven' && 'border-emerald-500/40',
      )}
    >
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {tone === 'proven' && verify?.status === 'PROVEN' && (
          <Badge className="w-fit bg-emerald-600">PROVEN</Badge>
        )}
        {tone === 'fail' && verify?.status === 'COUNTEREXAMPLE' && (
          <Badge variant="destructive" className="w-fit">
            COUNTEREXAMPLE
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {tests?.map((t) => (
          <div key={t.name} className="flex items-start gap-2">
            <Badge variant={t.pass ? 'secondary' : 'destructive'}>{t.pass ? 'PASS' : 'FAIL'}</Badge>
            <div>
              <p className="font-medium">{t.name}</p>
              <p className="text-xs text-muted-foreground">{t.description}</p>
            </div>
          </div>
        ))}
        {verify?.status === 'COUNTEREXAMPLE' && (
          <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
            <p className="font-medium text-destructive">{verify.violatedProperty}</p>
            <pre className="text-xs">{JSON.stringify(verify.input, null, 2)}</pre>
            <ol className="list-decimal space-y-1 pl-4 text-xs">
              {verify.trace.map((tr) => (
                <li key={tr.step}>
                  <span className="font-medium">{tr.step}：</span>
                  {tr.detail}
                </li>
              ))}
            </ol>
            {onFix && (
              <Button size="sm" onClick={onFix}>
                一键按反例修复
              </Button>
            )}
          </div>
        )}
        {verify?.status === 'PROVEN' && (
          <p className="text-muted-foreground">
            搜索空间 {verify.searchSpace} · {verify.constraintsChecked.join('；')}
          </p>
        )}
        {footer && <p className="text-xs text-muted-foreground">{footer}</p>}
      </CardContent>
    </Card>
  )
}