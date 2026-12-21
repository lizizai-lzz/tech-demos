import type { ScenarioId } from './pdd-solver'

export type ScenarioMeta = {
  id: ScenarioId
  title: string
  summary: string
  businessNeed: string
  intentQuestions: Array<{ key: string; label: string; description: string }>
}

export const SCENARIOS: ScenarioMeta[] = [
  {
    id: 'checkout',
    title: '结账满 $50 免运费',
    summary: 'PDD Kit 官方经典案例：边界比较与优惠券顺序',
    businessNeed:
      '订单满 $50 免 $5 运费。需澄清正好 $50.00 是否免邮，以及优惠券在门槛计算前还是后扣减。',
    intentQuestions: [
      {
        key: 'exactly50Free',
        label: '正好 $50.00 免邮？',
        description: '澄清 `>` 与 `>=` 在边界上的差异',
      },
      {
        key: 'couponBeforeThreshold',
        label: '优惠券先扣减再算门槛？',
        description: '防止「先判断门槛再扣券」的规约盲区',
      },
    ],
  },
  {
    id: 'transfer',
    title: '账户转账守恒',
    summary: '余额非负、总额守恒、拒绝负金额注入',
    businessNeed:
      'A→B 转账：余额不可为负，系统内资金总额不变，禁止负金额绕过扣款。',
    intentQuestions: [
      {
        key: 'rejectNegativeTransferAmount',
        label: '拒绝负金额转账？',
        description: '阻断 amount&lt;0 的方向翻转攻击',
      },
      {
        key: 'conservation',
        label: '强制总额守恒？',
        description: '转账前后 A+B 总和不变',
      },
    ],
  },
  {
    id: 'ratelimit',
    title: 'API 滑动窗口限流',
    summary: '配额上界与窗口重置边界',
    businessNeed: '1 秒窗口最多放行 5 次请求，跨窗口应重置计数。',
    intentQuestions: [
      {
        key: 'inclusiveLimit',
        label: '第 5 个请求应放行？',
        description: '明确 `<` 与 `<=` 在配额上的语义',
      },
      {
        key: 'resetAtWindowBoundary',
        label: '跨窗口清零计数？',
        description: '防止旧窗口计数泄漏',
      },
    ],
  },
]

export function scenarioById(id: ScenarioId): ScenarioMeta {
  return SCENARIOS.find((s) => s.id === id)!
}