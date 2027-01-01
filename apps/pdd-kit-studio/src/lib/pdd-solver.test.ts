import { describe, expect, test } from 'bun:test'
import {
  defaultBuggyCheckoutImpl,
  defaultBuggyRateLimitImpl,
  defaultBuggyTransferImpl,
  defaultCheckoutIntent,
  defaultRateLimitIntent,
  defaultTransferIntent,
  fixCheckoutImpl,
  fixRateLimitImpl,
  fixTransferImpl,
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
} from './pdd-solver'

describe('结账免运费', () => {
  test('漏洞实现单元测试仍全绿', () => {
    const impl = defaultBuggyCheckoutImpl()
    const tests = runCheckoutUnitTests(impl)
    expect(tests.every((t) => t.pass)).toBe(true)
  })

  test('漏洞实现存在形式化反例', () => {
    const result = verifyCheckout(defaultBuggyCheckoutImpl(), defaultCheckoutIntent())
    expect(result.status).toBe('COUNTEREXAMPLE')
  })

  test('修复后 PROVEN', () => {
    const fixed = fixCheckoutImpl(defaultBuggyCheckoutImpl())
    const result = verifyCheckout(fixed, defaultCheckoutIntent())
    expect(result.status).toBe('PROVEN')
  })

  test('对抗审查抓住弱规约', () => {
    const findings = runAdversarialAudit('checkout', weakCheckoutIntent())
    expect(findings.length).toBeGreaterThan(0)
  })
})

describe('账户转账', () => {
  test('漏洞实现单元测试仍全绿', () => {
    const tests = runTransferUnitTests(defaultBuggyTransferImpl())
    expect(tests.every((t) => t.pass)).toBe(true)
  })

  test('漏洞实现存在反例', () => {
    const result = verifyTransfer(defaultBuggyTransferImpl(), defaultTransferIntent())
    expect(result.status).toBe('COUNTEREXAMPLE')
  })

  test('修复后 PROVEN', () => {
    const fixed = fixTransferImpl(defaultBuggyTransferImpl())
    const result = verifyTransfer(fixed, defaultTransferIntent())
    expect(result.status).toBe('PROVEN')
  })

  test('弱规约审查', () => {
    const findings = runAdversarialAudit('transfer', weakTransferIntent())
    expect(findings.some((f) => f.id === 'transfer-negative')).toBe(true)
  })
})

describe('滑动窗口限流', () => {
  test('漏洞实现单元测试仍全绿', () => {
    const tests = runRateLimitUnitTests(defaultBuggyRateLimitImpl())
    expect(tests.every((t) => t.pass)).toBe(true)
  })

  test('漏洞实现存在反例', () => {
    const result = verifyRateLimit(defaultBuggyRateLimitImpl(), defaultRateLimitIntent())
    expect(result.status).toBe('COUNTEREXAMPLE')
  })

  test('修复后 PROVEN', () => {
    const fixed = fixRateLimitImpl(defaultBuggyRateLimitImpl())
    const result = verifyRateLimit(fixed, defaultRateLimitIntent())
    expect(result.status).toBe('PROVEN')
  })

  test('弱规约审查', () => {
    const findings = runAdversarialAudit('ratelimit', weakRateLimitIntent())
    expect(findings.length).toBeGreaterThan(0)
  })
})