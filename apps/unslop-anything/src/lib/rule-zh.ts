/** 规则 id → 简短中文说明（界面展示用） */
export const RULE_ZH: Record<string, string> = {
  "slop-gradient": "紫/靛/粉渐变：典型 AI 默认配色",
  "gradient-text": "渐变填充文字",
  "template-theme": "仍在使用脚手架默认主题色",
  "glow-shadow": "带彩色光晕的阴影",
  "status-dot": "装饰性彩色状态小圆点",
  "nested-cards": "卡片套卡片",
  "glass-everywhere": "多处毛玻璃/模糊",
  "sparkle-icon": "闪光/✨ 图标（常表示 AI）",
  "emoji-icon": "用 emoji 充当图标",
  "unverified-claim": "未证实的社会证明或速度宣称",
  "buzzword-copy": "营销套话",
  "welcome-back": "「Welcome back」占用首屏",
  "invented-stat": "硬编码的假 KPI/统计",
  "tracked-caps-label": "大写+字间距的眉标小字",
  "vague-button": "按钮文案不说清动作",
};

export function ruleLabelZh(ruleId: string, fallbackMessage?: string): string {
  return RULE_ZH[ruleId] ?? fallbackMessage ?? ruleId;
}

export const SEVERITY_ZH: Record<string, string> = {
  critical: "严重",
  noticeable: "明显",
  minor: "轻微",
};