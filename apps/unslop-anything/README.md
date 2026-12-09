# Unslop Anything 诊室

单页**空跑**演示：用上游 [erkamyaman/unslop-anything](https://github.com/erkamyaman/unslop-anything)（MIT）自带的 33 条无模型检测规则，扫描本目录内预置的「AI slop」样板源码，并在界面展示官方 JSON 报告与治疗前/后对照。

灵感参考：[Ram Maheshwari 介绍帖](https://x.com/rammcodes/status/2127403800659181964)。易混项目 [heydamir/unslop](https://github.com/heydamir/unslop) 是另一套 Agent 改界面技能，**不是**本 demo 依赖。

## 一键本地启动

```bash
cd apps/unslop-anything
bun install
bun run dev
```

浏览器打开终端提示的本地地址（默认 `http://localhost:5173`）。

## 本 demo 做什么

- 三套预置样板：**紫渐变仪表盘**、**卡片堆叠首页**、**营销落地页**
- 每套包含：可渲染的治疗前界面、供检测器扫描的 `fixtures/<name>/before.tsx`、**手写**治疗后对照（非自动 `treat`）
- 构建前运行 `bunx unslop-anything detect --json` 生成 `src/data/reports/*.json` 并嵌入页面

## 本 demo 不做什么

- 不调用任何 LLM / OpenAI / Claude / Gemini / Grok 等
- 不实现自动 `treat` 改码
- 无登录、无后端、不扫描你机器上任意仓库

## 版本钉选说明

`bunfig.toml` 中 `minimumReleaseAge = 259200`（72 小时供应护栏）**不可删除**。

依赖钉在 **`unslop-anything@3.2.0`**（2026-11-25 发布，满足护栏）。更新的 `3.3.x` 未满 72 小时，安装会被护栏拒绝——请勿关护栏追新版本。

## 脚本

| 命令 | 说明 |
|------|------|
| `bun run dev` | 开发服务器 |
| `bun run build` | 重新生成报告 + 生产构建 |
| `bun test` | 对样板跑官方检测器断言 |
| `bun run generate:reports` | 仅刷新 JSON 报告 |

## 目录

- `fixtures/` — 治疗前/后源码（检测器输入）
- `src/previews/` — 手写治疗后渲染组件
- `scripts/generate-reports.mjs` — 调用官方 CLI