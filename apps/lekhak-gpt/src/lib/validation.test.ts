import { describe, expect, test } from 'bun:test'
import { checkLatinText } from './validation'

describe('checkLatinText', () => {
  test('拉丁示例文本通过', () => {
    expect(checkLatinText('Hello there\nHave a nice day')).toEqual({ ok: true })
    expect(checkLatinText('café — 2025!')).toEqual({ ok: true })
  })

  test('中文与 emoji 给出提示', () => {
    const cn = checkLatinText('你好 world')
    expect(cn.ok).toBe(false)
    if (!cn.ok) expect(cn.message).toContain('中文')

    const em = checkLatinText('Hi 🎉')
    expect(em.ok).toBe(false)
    if (!em.ok) expect(em.message).toContain('emoji')
  })

  test('空文本提示', () => {
    const r = checkLatinText('   ')
    expect(r.ok).toBe(false)
  })
})