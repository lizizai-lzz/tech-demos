/**
 * 纯 TypeScript 确定性形式化求解器 — 面向 PDD Kit Studio 三套演示场景。
 */

export type ScenarioId = 'checkout' | 'transfer' | 'ratelimit'

export type TraceStep = {
  step: string
  detail: string
}

export type ProvenResult = {
  status: 'PROVEN'
  searchSpace: number
  constraintsChecked: string[]
}

export type CounterexampleResult = {
  status: 'COUNTEREXAMPLE'
  violatedProperty: string
  input: Record<string, unknown>
  trace: TraceStep[]
  searchSpace: number
}

export type VerifyResult = ProvenResult | CounterexampleResult

export type UnitTestCase = {
  name: string
  pass: boolean
  description: string
}

// --- 场景 1：结账免运费 ---

export const FREE_SHIPPING_THRESHOLD_CENTS = 5000
export const SHIPPING_FEE_CENTS = 500

export type CheckoutIntent = {
  /** 正好 $50.00 是否免邮？ */
  exactly50Free: boolean
  /** 优惠券是否在门槛判断之前扣减？ */
  couponBeforeThreshold: boolean
}

export type CheckoutImpl = {
  /** true = `>`，false = `>=` */
  useStrictGreaterThan: boolean
  /** true = 先扣券再判断门槛 */
  couponBeforeThreshold: boolean
}

export function checkoutEffectiveSubtotal(
  subtotalCents: number,
  couponCents: number,
  impl: CheckoutImpl,
): number {
  if (impl.couponBeforeThreshold) {
    return Math.max(0, subtotalCents - couponCents)
  }
  return subtotalCents
}

export function checkoutHasFreeShipping(
  subtotalCents: number,
  couponCents: number,
  impl: CheckoutImpl,
): boolean {
  const effective = checkoutEffectiveSubtotal(subtotalCents, couponCents, impl)
  if (impl.useStrictGreaterThan) {
    return effective > FREE_SHIPPING_THRESHOLD_CENTS
  }
  return effective >= FREE_SHIPPING_THRESHOLD_CENTS
}

export function checkoutChargedShipping(
  subtotalCents: number,
  couponCents: number,
  impl: CheckoutImpl,
): number {
  return checkoutHasFreeShipping(subtotalCents, couponCents, impl) ? 0 : SHIPPING_FEE_CENTS
}

export function specExpectsFreeShipping(
  subtotalCents: number,
  couponCents: number,
  intent: CheckoutIntent,
): boolean {
  const effective = intent.couponBeforeThreshold
    ? Math.max(0, subtotalCents - couponCents)
    : subtotalCents
  if (intent.exactly50Free) {
    return effective >= FREE_SHIPPING_THRESHOLD_CENTS
  }
  return effective > FREE_SHIPPING_THRESHOLD_CENTS
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

function enumerateCheckoutInputs(): Array<{ subtotalCents: number; couponCents: number }> {
  const subtotals = [0, 4000, 4900, 4999, 5000, 5001, 5100, 6000, 8000]
  const coupons = [0, 500, 1000, 2000, 4900]
  const out: Array<{ subtotalCents: number; couponCents: number }> = []
  for (const subtotalCents of subtotals) {
    for (const couponCents of coupons) {
      if (couponCents <= subtotalCents + 1000) {
        out.push({ subtotalCents, couponCents })
      }
    }
  }
  return out
}

export function runCheckoutUnitTests(impl: CheckoutImpl): UnitTestCase[] {
  return [
    {
      name: '高客单免邮',
      description: `${formatCents(6000)} 购物车应免邮`,
      pass: checkoutHasFreeShipping(6000, 0, impl),
    },
    {
      name: '低客单收运费',
      description: `${formatCents(4000)} 购物车应收 $5 运费`,
      pass: !checkoutHasFreeShipping(4000, 0, impl),
    },
    {
      name: '略高于门槛',
      description: `${formatCents(5100)} 应免邮`,
      pass: checkoutHasFreeShipping(5100, 0, impl),
    },
    {
      name: '满减后仍高客单',
      description: `${formatCents(7000)} 减 ${formatCents(500)} 券后仍免邮（实现路径）`,
      pass: checkoutHasFreeShipping(7000, 500, impl),
    },
  ]
}

export function verifyCheckout(
  impl: CheckoutImpl,
  intent: CheckoutIntent,
): VerifyResult {
  const inputs = enumerateCheckoutInputs()
  for (const { subtotalCents, couponCents } of inputs) {
    const implFree = checkoutHasFreeShipping(subtotalCents, couponCents, impl)
    const specFree = specExpectsFreeShipping(subtotalCents, couponCents, intent)
    if (implFree !== specFree) {
      const effective = checkoutEffectiveSubtotal(subtotalCents, couponCents, impl)
      return {
        status: 'COUNTEREXAMPLE',
        violatedProperty: '免邮判定与形式化规约不一致',
        input: {
          subtotal: formatCents(subtotalCents),
          coupon: formatCents(couponCents),
          effectiveSubtotal: formatCents(effective),
        },
        trace: [
          {
            step: '输入',
            detail: `购物车 ${formatCents(subtotalCents)}，优惠券 ${formatCents(couponCents)}`,
          },
          {
            step: '实现',
            detail: `有效金额 ${formatCents(effective)} → ${implFree ? '免邮' : `收运费 ${formatCents(SHIPPING_FEE_CENTS)}`}（比较符 ${impl.useStrictGreaterThan ? '>' : '>='}，券顺序 ${impl.couponBeforeThreshold ? '先扣券' : '后扣券'}）`,
          },
          {
            step: '规约',
            detail: `期望 ${specFree ? '免邮' : '应收运费'}（正好 $50: ${intent.exactly50Free ? '是' : '否'}；券顺序: ${intent.couponBeforeThreshold ? '先扣券' : '后扣券'}）`,
          },
        ],
        searchSpace: inputs.length,
      }
    }
  }
  return {
    status: 'PROVEN',
    searchSpace: inputs.length,
    constraintsChecked: [
      '免邮布尔判定与 Intent Spec 在全离散输入域一致',
      `门槛 ${formatCents(FREE_SHIPPING_THRESHOLD_CENTS)} 边界覆盖`,
    ],
  }
}

export function defaultBuggyCheckoutImpl(): CheckoutImpl {
  return { useStrictGreaterThan: true, couponBeforeThreshold: false }
}

export function fixCheckoutImpl(
  impl: CheckoutImpl,
  counterexample?: CounterexampleResult,
): CheckoutImpl {
  const next = { ...impl }
  if (counterexample) {
    const eff = String(counterexample.input.effectiveSubtotal)
    if (eff === '$50.00') {
      next.useStrictGreaterThan = false
    }
    const coupon = String(counterexample.input.coupon)
    if (coupon !== '$0.00') {
      next.couponBeforeThreshold = true
    }
  } else {
    next.useStrictGreaterThan = false
    next.couponBeforeThreshold = true
  }
  return next
}

// --- 场景 2：账户转账 ---

export type TransferIntent = {
  nonNegativeBalances: boolean
  conservation: boolean
  rejectNegativeTransferAmount: boolean
}

export type TransferImpl = {
  rejectNegativeAmount: boolean
  enforceConservation: boolean
  clampSourceToZero: boolean
}

export type TransferInput = {
  balanceA: number
  balanceB: number
  amount: number
}

export function runTransfer(
  input: TransferInput,
  impl: TransferImpl,
): { ok: true; balanceA: number; balanceB: number } | { ok: false; reason: string } {
  const { balanceA, balanceB, amount } = input

  if (impl.rejectNegativeAmount && amount < 0) {
    return { ok: false, reason: '拒绝负金额转账' }
  }

  if (!impl.rejectNegativeAmount && amount < 0) {
    const stolen = Math.abs(amount)
    const newA = balanceA + stolen
    const newB = balanceB - stolen
    if (newB < 0) {
      return { ok: false, reason: '余额不足' }
    }
    if (!impl.enforceConservation) {
      return { ok: true, balanceA: newA + 1, balanceB: newB }
    }
    return { ok: true, balanceA: newA, balanceB: newB }
  }

  let xfer = amount
  if (xfer > balanceA) {
    if (impl.clampSourceToZero) {
      xfer = balanceA
    } else {
      return { ok: false, reason: '余额不足' }
    }
  }

  const newA = balanceA - xfer
  const newB = balanceB + xfer

  if (!impl.enforceConservation && xfer > 0 && amount > balanceA) {
    return { ok: true, balanceA: newA, balanceB: newB + 1 }
  }

  if (newA < 0 || newB < 0) {
    return { ok: false, reason: '负余额' }
  }

  return { ok: true, balanceA: newA, balanceB: newB }
}

function enumerateTransferInputs(): TransferInput[] {
  const balances = [0, 10, 50, 100, 200]
  const amounts = [-50, -1, 0, 1, 50, 150]
  const out: TransferInput[] = []
  for (const balanceA of balances) {
    for (const balanceB of balances) {
      for (const amount of amounts) {
        out.push({ balanceA, balanceB, amount })
      }
    }
  }
  return out
}

export function runTransferUnitTests(impl: TransferImpl): UnitTestCase[] {
  const t1 = runTransfer({ balanceA: 100, balanceB: 50, amount: 20 }, impl)
  const t2 = runTransfer({ balanceA: 200, balanceB: 0, amount: 30 }, impl)
  return [
    {
      name: '正常转账',
      description: 'A→B 转账 20，余额变化合理',
      pass: t1.ok && t1.balanceA === 80 && t1.balanceB === 70,
    },
    {
      name: '从零余额收款',
      description: 'B 从 0 收到 30',
      pass: t2.ok && t2.balanceA === 170 && t2.balanceB === 30,
    },
    {
      name: '小额转账',
      description: '转账 1 元成功',
      pass: runTransfer({ balanceA: 50, balanceB: 10, amount: 1 }, impl).ok,
    },
  ]
}

export function verifyTransfer(
  impl: TransferImpl,
  intent: TransferIntent,
): VerifyResult {
  const inputs = enumerateTransferInputs()
  for (const input of inputs) {
    const result = runTransfer(input, impl)
    const sumBefore = input.balanceA + input.balanceB

    if (intent.rejectNegativeTransferAmount && input.amount < 0 && result.ok) {
      return transferCounterexample(
        input,
        '规约要求拒绝负金额转账',
        impl,
        result,
        inputs.length,
      )
    }

    if (intent.nonNegativeBalances && result.ok) {
      if (result.balanceA < 0 || result.balanceB < 0) {
        return transferCounterexample(
          input,
          '转账后余额出现负数',
          impl,
          result,
          inputs.length,
        )
      }
    }

    if (intent.conservation && result.ok) {
      const sumAfter = result.balanceA + result.balanceB
      if (sumAfter !== sumBefore) {
        return transferCounterexample(
          input,
          `总额不守恒：前 ${sumBefore} ≠ 后 ${sumAfter}`,
          impl,
          result,
          inputs.length,
        )
      }
    }
  }
  return {
    status: 'PROVEN',
    searchSpace: inputs.length,
    constraintsChecked: [
      '非负余额',
      '转账前后总额守恒',
      '负金额注入边界',
    ],
  }
}

function transferCounterexample(
  input: TransferInput,
  violatedProperty: string,
  impl: TransferImpl,
  result: { ok: true; balanceA: number; balanceB: number },
  searchSpace: number,
): CounterexampleResult {
  return {
    status: 'COUNTEREXAMPLE',
    violatedProperty,
    input: {
      balanceA: input.balanceA,
      balanceB: input.balanceB,
      amount: input.amount,
    },
    trace: [
      {
        step: '输入',
        detail: `A=${input.balanceA}, B=${input.balanceB}, 金额=${input.amount}`,
      },
      {
        step: '实现',
        detail: `校验负金额=${impl.rejectNegativeAmount ? '开' : '关'}，守恒=${impl.enforceConservation ? '开' : '关'}，钳制透支=${impl.clampSourceToZero ? '开' : '关'}`,
      },
      {
        step: '结果',
        detail: `A'=${result.balanceA}, B'=${result.balanceB}`,
      },
    ],
    searchSpace,
  }
}

export function defaultBuggyTransferImpl(): TransferImpl {
  return {
    rejectNegativeAmount: false,
    enforceConservation: false,
    clampSourceToZero: true,
  }
}

export function fixTransferImpl(impl: TransferImpl): TransferImpl {
  return {
    ...impl,
    rejectNegativeAmount: true,
    enforceConservation: true,
    clampSourceToZero: false,
  }
}

// --- 场景 3：滑动窗口限流 ---

export type RateLimitIntent = {
  maxPerWindow: number
  /** true = 第 max 个请求仍应放行 */
  inclusiveLimit: boolean
  /** 窗口滚动后计数应清零 */
  resetAtWindowBoundary: boolean
}

export type RateLimitImpl = {
  maxRequests: number
  windowMs: number
  /** true = 使用 count <= max（多放行一次，经典 off-by-one） */
  useInclusiveCeilingBug: boolean
  /** false = 窗口边界不清零 */
  resetOnWindowRoll: boolean
}

export type RateEvent = { timestampMs: number }

export function countInWindow(events: RateEvent[], nowMs: number, windowMs: number): number {
  const start = nowMs - windowMs + 1
  return events.filter((e) => e.timestampMs >= start && e.timestampMs <= nowMs).length
}

export function rateLimitAllow(
  events: RateEvent[],
  nowMs: number,
  impl: RateLimitImpl,
): boolean {
  const count = countInWindow(events, nowMs, impl.windowMs)
  if (impl.useInclusiveCeilingBug) {
    return count <= impl.maxRequests
  }
  return count < impl.maxRequests
}

export function simulateRateSequence(
  timestamps: number[],
  impl: RateLimitImpl,
): { allowed: boolean[]; counts: number[] } {
  const events: RateEvent[] = []
  const allowed: boolean[] = []
  const counts: number[] = []
  for (const t of timestamps) {
    if (impl.resetOnWindowRoll && events.length > 0) {
      const last = events[events.length - 1]!.timestampMs
      if (t - last > impl.windowMs) {
        events.length = 0
      }
    }
    const count = countInWindow(events, t, impl.windowMs)
    const allow = rateLimitAllow(events, t, impl)
    allowed.push(allow)
    counts.push(count)
    if (allow) {
      events.push({ timestampMs: t })
    }
  }
  return { allowed, counts }
}

export function runRateLimitUnitTests(impl: RateLimitImpl): UnitTestCase[] {
  const seq = simulateRateSequence([0, 100, 200], impl)
  return [
    {
      name: '低速三连',
      description: '间隔 100ms 的 3 次请求应全部放行',
      pass: seq.allowed.every(Boolean),
    },
    {
      name: '单窗口低频',
      description: '2 次请求在配额内',
      pass: simulateRateSequence([0, 50], impl).allowed.every(Boolean),
    },
  ]
}

function enumerateRateSequences(): number[][] {
  const patterns: number[][] = []
  const max = 5
  for (let n = 1; n <= max; n++) {
    const base = Array.from({ length: n }, (_, i) => i * 100)
    patterns.push(base)
    patterns.push(base.map((t) => t + 50))
  }
  patterns.push([0, 100, 200, 300, 400, 500, 600])
  patterns.push([0, 999, 1000, 1001])
  return patterns
}

export function verifyRateLimit(
  impl: RateLimitImpl,
  intent: RateLimitIntent,
): VerifyResult {
  const cfg = { ...impl, maxRequests: intent.maxPerWindow }
  const sequences = enumerateRateSequences()
  let searchSpace = 0

  for (const timestamps of sequences) {
    const { allowed } = simulateRateSequence(timestamps, cfg)
  const events: RateEvent[] = []
    for (let i = 0; i < timestamps.length; i++) {
      searchSpace++
      const now = timestamps[i]!
      const countBefore = countInWindow(events, now, cfg.windowMs)
      const allow = allowed[i]!

      const maxAdmit = intent.inclusiveLimit
        ? intent.maxPerWindow - 1
        : intent.maxPerWindow - 2
      const specAllows = countBefore <= maxAdmit

      if (allow !== specAllows) {
        return {
          status: 'COUNTEREXAMPLE',
          violatedProperty:
            countBefore >= intent.maxPerWindow
              ? '配额边界 off-by-one（<= vs <）'
              : '放行判定与规约不一致',
          input: { timestamps, index: i, countBefore, nowMs: now },
          trace: buildRateTrace(timestamps, allowed, i, cfg, intent),
          searchSpace,
        }
      }

      if (allow) {
        events.push({ timestampMs: now })
      }
    }

    for (let i = 0; i < timestamps.length; i++) {
      const now = timestamps[i]!
      const windowCount = countInWindow(
        events.filter((e) => e.timestampMs <= now),
        now,
        cfg.windowMs,
      )
      if (windowCount > intent.maxPerWindow) {
        return {
          status: 'COUNTEREXAMPLE',
          violatedProperty: `窗口内放行 ${windowCount} 次，超过配额 ${intent.maxPerWindow}`,
          input: { timestamps, at: now, windowCount },
          trace: buildRateTrace(timestamps, allowed, i, cfg, intent),
          searchSpace,
        }
      }
    }

    if (intent.resetAtWindowBoundary) {
      const gapIdx = timestamps.findIndex(
        (t, idx) => idx > 0 && t - timestamps[idx - 1]! > cfg.windowMs,
      )
      if (gapIdx > 0 && !cfg.resetOnWindowRoll) {
        return {
          status: 'COUNTEREXAMPLE',
          violatedProperty: '窗口滚动后未重置计数器',
          input: { timestamps, gapIndex: gapIdx },
          trace: buildRateTrace(timestamps, allowed, gapIdx, cfg, intent),
          searchSpace,
        }
      }
    }
  }
  return {
    status: 'PROVEN',
    searchSpace,
    constraintsChecked: [
      `配额上界 ≤ ${intent.maxPerWindow}`,
      '边界比较符',
      '窗口重置',
    ],
  }
}

function buildRateTrace(
  timestamps: number[],
  allowed: boolean[],
  index: number,
  impl: RateLimitImpl,
  intent: RateLimitIntent,
): TraceStep[] {
  return [
    {
      step: '时序',
      detail: timestamps.map((t, i) => `t${i}=${t}ms${allowed[i] ? '✓' : '✗'}`).join(', '),
    },
    {
      step: '边界',
      detail: `第 ${index} 个请求：实现比较 ${impl.useInclusiveCeilingBug ? '<=' : '<'} ${impl.maxRequests}；规约最多 ${intent.maxPerWindow} 次/窗`,
    },
    {
      step: '窗口',
      detail: `窗口 ${impl.windowMs}ms，滚动重置=${impl.resetOnWindowRoll ? '是' : '否'}`,
    },
  ]
}

export function defaultBuggyRateLimitImpl(): RateLimitImpl {
  return {
    maxRequests: 5,
    windowMs: 1000,
    useInclusiveCeilingBug: true,
    resetOnWindowRoll: false,
  }
}

export function fixRateLimitImpl(impl: RateLimitImpl): RateLimitImpl {
  return {
    ...impl,
    useInclusiveCeilingBug: false,
    resetOnWindowRoll: true,
  }
}

// --- 对抗式规约审查 ---

export type AuditFinding = {
  id: string
  title: string
  description: string
  severity: 'high' | 'medium'
  suggestedIntentPatch: Record<string, unknown>
}

export function runAdversarialAudit(
  scenario: ScenarioId,
  intent: CheckoutIntent | TransferIntent | RateLimitIntent,
): AuditFinding[] {
  const findings: AuditFinding[] = []
  if (scenario === 'checkout') {
    const c = intent as CheckoutIntent
    if (!c.couponBeforeThreshold) {
      findings.push({
        id: 'checkout-coupon-order',
        title: '优惠券扣减顺序未写入规约',
        description:
          '攻击者可构造「购物车 $55 + $10 券」：若实现先算门槛再扣券，客户付运费但业务认为应免邮。',
        severity: 'high',
        suggestedIntentPatch: { couponBeforeThreshold: true },
      })
    }
    if (!c.exactly50Free) {
      findings.push({
        id: 'checkout-exact-50',
        title: '正好 $50.00 边界未澄清',
        description: '经典 off-by-one：实现使用 `>` 时，$50.00 误收 $5 运费。',
        severity: 'high',
        suggestedIntentPatch: { exactly50Free: true },
      })
    }
  } else if (scenario === 'transfer') {
    const t = intent as TransferIntent
    if (!t.rejectNegativeTransferAmount) {
      findings.push({
        id: 'transfer-negative',
        title: '负金额转账未禁止',
        description: '传入 amount=-X 可绕过扣款方向，实现把绝对值转走造成透支。',
        severity: 'high',
        suggestedIntentPatch: { rejectNegativeTransferAmount: true },
      })
    }
    if (!t.conservation) {
      findings.push({
        id: 'transfer-conservation',
        title: '总额守恒未列为不变量',
        description: '实现可「复制」资金：总额在转账前后不一致。',
        severity: 'medium',
        suggestedIntentPatch: { conservation: true },
      })
    }
  } else {
    const r = intent as RateLimitIntent
    if (!r.inclusiveLimit) {
      findings.push({
        id: 'ratelimit-inclusive',
        title: '配额边界语义模糊',
        description: '未声明第 N 个请求是否应放行，易出现 <= / < 差一。',
        severity: 'high',
        suggestedIntentPatch: { inclusiveLimit: true },
      })
    }
    if (!r.resetAtWindowBoundary) {
      findings.push({
        id: 'ratelimit-reset',
        title: '窗口重置未规约',
        description: '跨窗口后旧计数泄漏，导致误限流或超额放行。',
        severity: 'medium',
        suggestedIntentPatch: { resetAtWindowBoundary: true },
      })
    }
  }
  return findings
}

export function defaultCheckoutIntent(): CheckoutIntent {
  return { exactly50Free: true, couponBeforeThreshold: true }
}

export function defaultTransferIntent(): TransferIntent {
  return {
    nonNegativeBalances: true,
    conservation: true,
    rejectNegativeTransferAmount: true,
  }
}

export function defaultRateLimitIntent(): RateLimitIntent {
  return {
    maxPerWindow: 5,
    inclusiveLimit: true,
    resetAtWindowBoundary: true,
  }
}

export function weakCheckoutIntent(): CheckoutIntent {
  return { exactly50Free: false, couponBeforeThreshold: false }
}

export function weakTransferIntent(): TransferIntent {
  return {
    nonNegativeBalances: true,
    conservation: false,
    rejectNegativeTransferAmount: false,
  }
}

export function weakRateLimitIntent(): RateLimitIntent {
  return {
    maxPerWindow: 5,
    inclusiveLimit: false,
    resetAtWindowBoundary: false,
  }
}

export type TrustLabel = 'Proven' | 'Tested' | 'Trusted' | 'N/A'

export type TrustMatrixRow = {
  property: string
  label: TrustLabel
  note: string
}

export function buildTrustMatrix(
  scenario: ScenarioId,
  verify: VerifyResult,
  unitTests: UnitTestCase[],
): TrustMatrixRow[] {
  const proven = verify.status === 'PROVEN'
  const testsGreen = unitTests.every((t) => t.pass)
  const rows: TrustMatrixRow[] = [
    {
      property: '形式化规约满足性',
      label: proven ? 'Proven' : 'Tested',
      note: proven
        ? `穷举 ${verify.searchSpace} 个状态`
        : '存在反例，见证明面板',
    },
    {
      property: '单元测试套件',
      label: testsGreen ? 'Tested' : 'N/A',
      note: testsGreen ? `${unitTests.length} 项全绿` : '测试失败',
    },
    {
      property: '业务假设（运费金额/配额常量）',
      label: 'Trusted',
      note: '演示常量，未单独证明',
    },
    {
      property: '第三方支付 / 网络 IO',
      label: 'N/A',
      note: '规约范围外',
    },
  ]
  if (scenario === 'checkout') {
    rows[2]!.note = `运费 ${formatCents(SHIPPING_FEE_CENTS)}、门槛 ${formatCents(FREE_SHIPPING_THRESHOLD_CENTS)} 为受信假设`
  }
  return rows
}

export function generateMarkdownReport(opts: {
  scenario: ScenarioId
  scenarioTitle: string
  verify: VerifyResult
  unitTests: UnitTestCase[]
  matrix: TrustMatrixRow[]
}): string {
  const { scenarioTitle, verify, unitTests, matrix } = opts
  const status = verify.status === 'PROVEN' ? '✅ PROVEN' : '❌ COUNTEREXAMPLE'
  let md = `# PDD Kit Studio 报告 — ${scenarioTitle}\n\n`
  md += `## 证明状态\n\n${status}\n\n`
  if (verify.status === 'COUNTEREXAMPLE') {
    md += `### 反例\n\`\`\`json\n${JSON.stringify(verify.input, null, 2)}\n\`\`\`\n\n`
  }
  md += `## 可信度矩阵\n\n| 属性 | 标签 | 说明 |\n| --- | --- | --- |\n`
  for (const row of matrix) {
    md += `| ${row.property} | **${row.label}** | ${row.note} |\n`
  }
  md += `\n## 单元测试（常规）\n\n`
  for (const t of unitTests) {
    md += `- [${t.pass ? 'x' : ' '}] ${t.name}: ${t.description}\n`
  }
  md += `\n---\n生成于 PDD Kit Studio 演示工作台\n`
  return md
}

export const PDD_KIT_CI_SNIPPET = `# PDD Kit CI 门禁（片段）
# 安装: npm i -g @githubnext/pdd-kit  # 见 https://github.com/githubnext/pdd-kit

pdd-kit verify \\
  --plan plans/checkout-free-shipping.plan.md \\
  --impl src/checkout.ts \\
  --fail-on counterexample

# 在 GitHub Actions 中:
# - run: pdd-kit verify --ci --report reports/pdd-report.md
`