export type Live2DParams = {
  ParamAngleX: number
  ParamAngleY: number
  ParamAngleZ: number
  ParamEyeLOpen: number
  ParamEyeROpen: number
  ParamMouthOpenY: number
  ParamBodyAngleZ: number
}

export const DEFAULT_PARAMS: Live2DParams = {
  ParamAngleX: 0,
  ParamAngleY: 0,
  ParamAngleZ: 0,
  ParamEyeLOpen: 1,
  ParamEyeROpen: 1,
  ParamMouthOpenY: 0,
  ParamBodyAngleZ: 0,
}

export type ParamKey = keyof Live2DParams

export const PARAM_META: Array<{
  key: ParamKey
  label: string
  min: number
  max: number
  step: number
}> = [
  { key: 'ParamAngleX', label: '头部左右 (ParamAngleX)', min: -30, max: 30, step: 0.5 },
  { key: 'ParamAngleY', label: '头部上下 (ParamAngleY)', min: -25, max: 25, step: 0.5 },
  { key: 'ParamAngleZ', label: '头部倾斜 (ParamAngleZ)', min: -30, max: 30, step: 0.5 },
  { key: 'ParamEyeLOpen', label: '左眼睁开 (ParamEyeLOpen)', min: 0, max: 1, step: 0.02 },
  { key: 'ParamEyeROpen', label: '右眼睁开 (ParamEyeROpen)', min: 0, max: 1, step: 0.02 },
  { key: 'ParamMouthOpenY', label: '张嘴 (ParamMouthOpenY)', min: 0, max: 1, step: 0.02 },
  {
    key: 'ParamBodyAngleZ',
    label: '身体倾斜 (ParamBodyAngleZ)',
    min: -20,
    max: 20,
    step: 0.5,
  },
]

export const PIPELINE_STEPS = [
  { id: 0, title: '输入立绘', desc: '单张原创角色立绘' },
  { id: 1, title: '图层拆分', desc: '拆成独立分层 PNG' },
  { id: 2, title: '对齐与重叠检查', desc: '吸附错位与 IoU 质检' },
  { id: 3, title: '绑定参数', desc: 'Live2D 参数定义' },
  { id: 4, title: '动态预览', desc: '滑块驱动分层形变' },
] as const