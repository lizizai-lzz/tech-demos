import { describe, expect, test } from 'bun:test'
import {
  DEFAULT_FORM,
  labelsIncludeAll,
  PLAYBOOK_STEPS,
  playbookStepActions,
  SNAPSHOT_LABELS,
} from './playbook'

describe('剧本步骤', () => {
  test('包含改名、换地区、开通知三步', () => {
    expect(PLAYBOOK_STEPS.length).toBe(3)
    expect(playbookStepActions(PLAYBOOK_STEPS)).toEqual([
      'setValue',
      'setValue',
      'setChecked',
    ])
  })

  test('每步指向中文可访问名称', () => {
    const refs = PLAYBOOK_STEPS.map((s) => s.ref)
    expect(refs).toEqual(['项目名称', '发布地区', '评论通知'])
  })

  test('默认表单与第一步参数一致', () => {
    expect(DEFAULT_FORM.projectName).not.toBe(PLAYBOOK_STEPS[0].args?.[0])
    expect(PLAYBOOK_STEPS[0].args?.[0]).toBe('星河漫谈')
  })
})

describe('快照字段', () => {
  test('必需标签全集可校验', () => {
    expect(SNAPSHOT_LABELS).toHaveLength(4)
    expect(
      labelsIncludeAll(['项目名称', '发布地区', '更新日期', '评论通知']),
    ).toBe(true)
    expect(labelsIncludeAll(['项目名称', '发布地区'])).toBe(false)
  })
})