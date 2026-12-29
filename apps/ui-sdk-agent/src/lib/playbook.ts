import type { AgentStep } from '@ui-sdk/react/agent'

/** 剧本要在快照里能找到的可访问名称 */
export const SNAPSHOT_LABELS = [
  '项目名称',
  '发布地区',
  '更新日期',
  '评论通知',
] as const

export type SnapshotLabel = (typeof SNAPSHOT_LABELS)[number]

export type PlaybookStep = AgentStep & {
  /** 控制台展示用中文说明 */
  title: string
}

/** 空跑剧本：依次改名、换地区、打开评论通知 */
export const PLAYBOOK_STEPS: PlaybookStep[] = [
  {
    title: '将项目名称改为「星河漫谈」',
    ref: '项目名称',
    action: 'setValue',
    args: ['星河漫谈'],
  },
  {
    title: '发布地区切换为「亚太地区」',
    ref: '发布地区',
    action: 'setValue',
    args: ['asia-pacific'],
  },
  {
    title: '开启评论通知',
    ref: '评论通知',
    action: 'setChecked',
    args: [true],
  },
]

export const DEFAULT_FORM = {
  projectName: '未命名内容项',
  region: 'china',
  updateDate: '2026-03-01',
  commentNotify: false,
} as const

export function labelsIncludeAll(
  snapshotLabels: Iterable<string | undefined>,
): boolean {
  const got = new Set(
    [...snapshotLabels].filter((l): l is string => Boolean(l)),
  )
  return SNAPSHOT_LABELS.every((label) => got.has(label))
}

export function playbookStepActions(steps: PlaybookStep[]): string[] {
  return steps.map((s) => s.action)
}