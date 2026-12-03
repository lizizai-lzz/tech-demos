import { DateInput } from '@ui-sdk/react/date-input'
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import { Switch, SwitchThumb } from '@ui-sdk/react/switch'

export const REGIONS = [
  { value: 'china', label: '中国大陆' },
  { value: 'asia-pacific', label: '亚太地区' },
  { value: 'europe', label: '欧洲' },
  { value: 'north-america', label: '北美' },
] as const

export type ProjectFormState = {
  projectName: string
  region: string
  updateDate: string
  commentNotify: boolean
}

type ProjectSettingsFormProps = {
  values: ProjectFormState
  onChange: (patch: Partial<ProjectFormState>) => void
}

export function ProjectSettingsForm({
  values,
  onChange,
}: ProjectSettingsFormProps) {
  return (
    <form
      className="settings-form"
      onSubmit={(e) => e.preventDefault()}
      aria-label="内容项目设置表单"
    >
      <header className="settings-form__header">
        <h1>内容项目设置</h1>
        <p>人类与脚本 Agent 共用同一套 UI SDK 控件；右侧控制台会实时读取快照。</p>
      </header>

      <div className="settings-form__fields">
        <Field name="project-name">
          <FieldLabel className="field-label">项目名称</FieldLabel>
          <Input
            className="ui-input"
            value={values.projectName}
            onValueChange={(value) => onChange({ projectName: value })}
            placeholder="输入内容项目名称"
          />
          <FieldDescription>将在发布页与协作成员列表中展示。</FieldDescription>
        </Field>

        <Field name="region">
          <FieldLabel className="field-label">发布地区</FieldLabel>
          <Select
            value={values.region}
            items={[...REGIONS]}
            onValueChange={(value) => {
              if (value) onChange({ region: value })
            }}
          >
            <SelectTrigger className="ui-select__trigger">
              <SelectValue placeholder="选择地区" />
              <ChevronDown aria-hidden="true" />
            </SelectTrigger>
            <SelectContent className="ui-select__content">
              {REGIONS.map((item) => (
                <SelectItem
                  key={item.value}
                  value={item.value}
                  className="ui-select__item"
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>决定 CDN 节点与默认语言环境。</FieldDescription>
        </Field>

        <Field name="update-date">
          <FieldLabel className="field-label">更新日期</FieldLabel>
          <DateInput
            className="ui-date"
            value={values.updateDate}
            onValueChange={(value) => {
              if (value) onChange({ updateDate: value })
            }}
          />
          <FieldDescription>计划内容刷新日期，Agent 可读取但本剧本不修改。</FieldDescription>
        </Field>

        <Field name="comment-notify">
          <div className="ui-switch-row">
            <div>
              <FieldLabel className="field-label">评论通知</FieldLabel>
              <FieldDescription>有新评论时通过邮件提醒编辑者。</FieldDescription>
            </div>
            <Switch
              className="ui-switch"
              checked={values.commentNotify}
              onCheckedChange={(checked) =>
                onChange({ commentNotify: checked })
              }
            >
              <SwitchThumb className="ui-switch__thumb" />
            </Switch>
          </div>
        </Field>
      </div>
    </form>
  )
}

function ChevronDown() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}