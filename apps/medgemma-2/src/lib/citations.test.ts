import { describe, expect, test } from 'bun:test'
import {
  getGuideline,
  passageSlice,
  resolveCitationAnchor,
} from './citations'

describe('引用偏移', () => {
  test('c1 对应「一般血压目标」段落', () => {
    const doc = getGuideline('htn-demo')
    expect(doc).toBeDefined()
    const anchor = resolveCitationAnchor(doc!, 'c1')
    expect(anchor).toBeDefined()
    const slice = passageSlice(doc!, anchor!)
    expect(slice).toContain('140 mmHg')
    expect(slice).toContain('90 mmHg')
  })
})