# ui-sdk-agent — UI SDK Agent Bridge 空跑设置台

灵感来源（形态与交互，**不调用任何 LLM、不依赖 ChatGPT/Claude 浏览器 Agent、不强制接 WebMCP**）：

- 上游：[vercel-labs/ui](https://github.com/vercel-labs/ui)（Apache-2.0，beta；文档 https://ui-sdk.dev）
- 来源帖（公开 X 备选，非书签）：[shadcn 讲解为何做 UI SDK](https://x.com/shadcn/status/2126032449582813307)（@shadcn，2026-11-26；本周热度很高）
- 官方发布：[Vercel Introducing the UI SDK](https://x.com/vercel/status/2120950020249895314)（2026-11-12）

本 demo 用 `@ui-sdk/react` 搭一个可编辑的「项目设置」表单，并用官方 `createAgent()` Agent Bridge 做**脚本化空跑**：侧栏逐步 `snapshot()` / `act()` 填表、改选项、开关通知，人与脚本操作同一套组件，无需模型。

## Goal

单页设置台：UI SDK 组件可被人类点选，也可被脚本 Agent 通过 Bridge 直接调用，展示「界面同时给人和 Agent 用」的空跑形态。

## MVP

### In

- Bun + Vite + React + TS；`bunfig.toml` 含 `minimumReleaseAge = 259200`（三天供应护栏，**禁止删掉**）
- 依赖 `@ui-sdk/react` 与 `@ui-sdk/core`（及 peer）。UI SDK 仍是 beta，发布很勤：安装时须钉住**已满足三天护栏**的版本（以本计划撰写时为例，`0.1.0-beta.20` 于 2026-11-29 发布，装不上；应钉 `0.1.0-beta.18` 或当时已满 72 小时的最新版），不要为了装最新版而关掉 `minimumReleaseAge`
- 表单控件必须来自 `@ui-sdk/react`（Input / Select / Switch 等，按文档给可访问名称），以便 Bridge 能 `snapshot` / `act`。UI SDK 本身无样式，用极简自写样式；侧栏外壳可用少量 shadcn/ui，但**不要**用 shadcn 控件替代 UI SDK 表单件
- 预置虚构「内容项目设置」：项目名、发布地区、更新日期、评论通知等
- 右侧 Agent 操作台：实时显示 `snapshot()`；脚本剧本逐步 `act()`（改项目名、换地区、拨开关等）；支持逐步播放 / 一次播完 / 重置；**无 LLM、无登录、无外部 API**
- 人可同时手工改同一表单，并能看见 snapshot 同步变化
- 中文界面
- `bun test`：剧本步骤与 snapshot 关键字段（label / actions）；`bun run build` 通过
- README：运行方式、灵感/上游、空跑边界、版本钉选说明

### Outs

- WebMCP / 浏览器内置 Agent、真实大模型 API、登录与云端同步、把本仓默认的 shadcn/ui 控件当成表单主体、多用户协同、生产主题系统。

## Tasks（垂直切片）

1. **脚手架** — `bunx create-vite`（react-ts）；先写 `bunfig.toml` 再安装；钉住合格的 `@ui-sdk/react` / `@ui-sdk/core`；README 骨架。本 `PLAN.md` 已在 main。
2. **设置表单** — UI SDK 组件组成项目设置页，人类可完整编辑；控件带稳定的可访问名称（如「项目名称」「发布地区」）。
3. **Agent Bridge 操作台** — `createAgent()`；snapshot 面板；剧本播放器（步骤高亮、调用 `act`、结果回显、重置）。
4. **测试与验收** — 剧本/snapshot 单测；build；PR 附至少一张截图和一段运行视频（打开页、手工改一项、播放 Agent 剧本）。

## Stack rationale

- **@ui-sdk/react Agent Bridge**：正是本周讨论的核心能力——Agent 不必截图或猜 DOM，直接读组件状态并调用开放动作。
- **脚本空跑**：把官方 Guide 里的 snapshot/act 做成可见时间线，避免依赖 WebMCP 或付费模型，也符合本仓「先看干净可演示形态」的惯例。
- **Bun + Vite + React**：与 AGENTS.md 一致；纯前端、无后端。

## Deferred

- 接 WebMCP，让外部 MCP 客户端操作同一页。
- 若 SDK 的 observability/history API 稳定，再做人 vs Agent 变更时间线与撤回。
- 把剧本改成用户可编辑的步骤列表（仍不接 LLM）。
